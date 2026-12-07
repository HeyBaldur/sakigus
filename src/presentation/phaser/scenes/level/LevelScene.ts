import Phaser from 'phaser';
import type { InputSource } from '../../../../application/ports/InputSource.ts';
import { idleSnapshot, type ActionSnapshot } from '../../../../domain/input/GameAction.ts';
import { createDefaultEnemyBehaviors } from '../../../../domain/enemies/enemyRegistry.ts';
import type { EnemyParameters } from '../../../../domain/enemies/EnemyBehavior.ts';
import {
  TILE_SIZE,
  entitiesOfType,
  isSolid,
  type LevelDefinition,
} from '../../../../domain/level/LevelDefinition.ts';
import { MOVEMENT_TUNING } from '../../../../domain/player/movementTuning.values.ts';
import {
  RUN_RULES,
  addPoints,
  collectGem,
  canCastSpark,
  collectPowerUp,
  collectSparkOrb,
  isBig,
  collectRelic,
  completeLevel,
  isGameOver,
  loseLife,
  registerStomp,
  resetStompChain,
  stompPoints,
  takeDamage,
  tickClock,
  type RunState,
  type PowerLevel,
} from '../../../../domain/run/RunState.ts';
import type { HudSnapshot } from '../../../bridge/GameBridge.ts';
import type { SceneServices } from '../../GameHandle.ts';
import { ForestBackdrop, addFireflies, addViewVignette } from '../forest/ForestBackdrop.ts';
import { forestKey } from '../forest/forestArt.ts';
import { buildTerrain, isOneWayTile } from './buildTerrain.ts';
import { ENEMY_ARCHETYPES, EnemyActor, type GroundProbe } from './EnemyActor.ts';
import { BLOCK_FEET_DROP, FEET_DROP, Hero, LOG_FEET_DROP } from './Hero.ts';
import { HomingPickups } from './HomingPickups.ts';
import { mergePendingEdges, withoutEdges } from './inputEdges.ts';
import { ACTOR_FEET, DEPTH, addLevelDecor } from './levelDecor.ts';
import { LevelEffects } from './LevelEffects.ts';
import { cellCenter, cellFloor, progressKey, tileKey, type WorldPoint } from './levelGrid.ts';
import { MAX_BOLTS, SparkBolts } from './SparkBolts.ts';
import { TouchTriggers } from './TouchTriggers.ts';

const GATE_SINK = 4;
const GATE_DOOR_CENTER = 118;
const CONTINUE_DELAY_SECONDS = 1.2;
const CELEBRATION_CHIMES = 6;
const CELEBRATION_TINTS = [0xc8ff8f, 0x7ff2e0, 0xffc94a, 0xb98bff] as const;
const STOMP_TOLERANCE = 18;
const SHATTER_POINTS = 50;
const PIT_DEATH_MARGIN = 60;

export const LEVEL_SCENE_KEY = 'level';
export const TITLE_RETURN_SCENE_KEY = 'title';

export interface LevelSceneData {
  readonly levelId: string;
  readonly run: RunState;
  readonly checkpoint?: WorldPoint;
  readonly collected?: readonly string[];
}

type Status = 'playing' | 'dying' | 'clearing';
type BlockKind = 'rune' | 'cracked' | 'spent';
type DefeatCause = 'fade' | 'pit';

interface Block {
  readonly image: Phaser.Physics.Arcade.Image;
  readonly column: number;
  readonly row: number;
  kind: BlockKind;
  readonly contents?: string;
}

const BLOCK_TEXTURES: Readonly<Record<BlockKind, string>> = {
  rune: 'runeBlock',
  cracked: 'crackedBlock',
  spent: 'spentBlock',
};

export class LevelScene extends Phaser.Scene implements GroundProbe {
  private readonly dependencies: SceneServices;
  private level!: LevelDefinition;
  private levelId = '';
  private run!: RunState;
  private status: Status = 'playing';
  private hero!: Hero;
  private inputSource!: InputSource;
  private backdrop!: ForestBackdrop;
  private effects!: LevelEffects;
  private triggers!: TouchTriggers;
  private homingPickups!: HomingPickups;
  private bolts!: SparkBolts;
  private enemies: EnemyActor[] = [];
  private blocks = new Map<string, Block>();
  private blockGroup!: Phaser.Physics.Arcade.StaticGroup;
  private queuedBlockHits: Block[] = [];
  private pendingCasts = 0;
  private checkpoint: WorldPoint | undefined;
  private collected = new Set<string>();
  private lastHudKey = '';
  private worldHeight = 0;
  private actions: ActionSnapshot = idleSnapshot();

  constructor(dependencies: SceneServices) {
    super({ key: LEVEL_SCENE_KEY });
    this.dependencies = dependencies;
  }

  init(data: LevelSceneData): void {
    this.levelId = data.levelId;
    this.run = data.run;
    this.checkpoint = data.checkpoint;
    this.collected = new Set(data.collected ?? []);
    this.status = 'playing';
    this.enemies = [];
    this.blocks = new Map();
    this.queuedBlockHits = [];
    this.pendingCasts = 0;
    this.lastHudKey = '';
  }

  create(): void {
    const loaded = this.dependencies.levels.load(this.levelId);
    if (!loaded.ok) throw new Error(loaded.error);
    this.level = loaded.value;
    const worldWidth = this.level.columns * TILE_SIZE;
    this.worldHeight = this.level.rows * TILE_SIZE;
    this.effects = new LevelEffects(this);
    this.triggers = new TouchTriggers();
    this.homingPickups = new HomingPickups(this, this.effects);
    this.backdrop = new ForestBackdrop(this);
    addLevelDecor(this, this.level);
    const terrain = buildTerrain(this, this.level);
    this.createBlocks();
    this.bolts = new SparkBolts(this, this.effects);
    this.physics.add.collider(this.bolts.group, terrain);
    this.physics.add.collider(this.bolts.group, this.blockGroup);
    this.createHero(terrain);
    this.createEnemies(terrain);
    this.createPickups();
    this.createCheckpoints();
    this.createGoal();
    addFireflies(this, worldWidth, this.worldHeight, 0xd8ff9a).setDepth(DEPTH.effects);
    addViewVignette(this, forestKey('vignette')).setDepth(DEPTH.vignette);
    this.physics.world.setBounds(0, 0, worldWidth, this.worldHeight + 400);
    this.physics.world.setBoundsCollision(true, true, false, false);
    this.hero.body.setCollideWorldBounds(true);
    this.followHero(worldWidth);
    this.listenForInput();
    this.dependencies.audio.playMusic('forest');
    this.dependencies.bridge.toUi.emit('screenChanged', { screen: 'level' });
    this.publishHud();
  }

  override update(time: number): void {
    this.backdrop.scrollTo(this.cameras.main.scrollX, time);
    this.actions = mergePendingEdges(this.actions, this.inputSource.poll());
    if (this.status === 'playing' && this.actions.pause.pressed) {
      this.dependencies.audio.play('pause');
      this.dependencies.bridge.toUi.emit('pauseRequested', {});
    }
    this.hero.syncGlow();
    this.publishHud();
    this.reportProbe();
  }

  isSolidAt(worldX: number, worldY: number): boolean {
    const column = Math.floor(worldX / TILE_SIZE);
    const row = Math.floor(worldY / TILE_SIZE);
    return isSolid(this.level, column, row) || this.blocks.has(tileKey(column, row));
  }

  private readonly stepSimulation = (deltaSeconds: number): void => {
    if (this.status !== 'playing') return;
    const actions = this.actions;
    this.actions = withoutEdges(actions);
    this.stepHero(actions, deltaSeconds);
    if (actions.attack.pressed) this.castSpark();
    this.bolts.step(deltaSeconds, this.cameras.main.worldView, this.enemies, (enemy) => {
      this.defeatEnemyWithBolt(enemy);
    });
    this.homingPickups.chase(this.heroChest(), deltaSeconds);
    this.hitNearestQueuedBlock();
    this.stepEnemies(deltaSeconds);
    this.resolveHeroContacts();
    this.run = tickClock(this.run, deltaSeconds);
    if (this.run.secondsLeft <= 0) this.loseLife('fade');
    if (this.hero.sprite.y > this.worldHeight + PIT_DEATH_MARGIN) this.loseLife('pit');
    this.hero.body.resetFlags();
    for (const enemy of this.enemies) enemy.body.resetFlags();
  };

  private createHero(terrain: Phaser.Tilemaps.TilemapLayer): void {
    const start = this.checkpoint ?? this.startPosition();
    this.hero = new Hero(this, start.x, start.y, MOVEMENT_TUNING, this.run.power);
    this.hero.setFeetDropProbe((x, y) => {
      const column = Math.floor(x / TILE_SIZE);
      const row = Math.floor((y + 4) / TILE_SIZE);
      if (this.blocks.has(tileKey(column, row))) return BLOCK_FEET_DROP;
      const tile = terrain.getTileAt(column, row) as Phaser.Tilemaps.Tile | null;
      return isOneWayTile(tile?.index ?? -1) ? LOG_FEET_DROP : FEET_DROP;
    });
    this.hero.sprite.setDepth(DEPTH.hero);
    this.physics.add.collider(this.hero.sprite, terrain);
    this.physics.add.collider(this.hero.sprite, this.blockGroup, (_hero, block) => {
      this.queueBlockHit(block as Phaser.Physics.Arcade.Image);
    });
  }

  private followHero(worldWidth: number): void {
    const camera = this.cameras.main;
    camera.setBounds(0, 0, worldWidth, this.worldHeight);
    camera.startFollow(this.hero.sprite, true, 0.12, 0.1, 0, 80);
    camera.setDeadzone(140, 140);
    camera.fadeIn(350, 0, 0, 0);
  }

  private listenForInput(): void {
    this.inputSource = this.dependencies.input;
    this.inputSource.poll();
    this.actions = idleSnapshot();
    const world = this.physics.world;
    world.on(Phaser.Physics.Arcade.Events.WORLD_STEP, this.stepSimulation);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off(Phaser.Scenes.Events.RESUME);
      world.off(Phaser.Physics.Arcade.Events.WORLD_STEP, this.stepSimulation);
    });
    this.events.on(Phaser.Scenes.Events.RESUME, () => {
      this.inputSource.poll();
    });
  }

  private reportProbe(): void {
    this.dependencies.reportHero?.({
      x: this.hero.sprite.x,
      y: this.hero.sprite.y,
      grounded: this.hero.grounded,
      state: this.status,
      power: this.run.power,
      score: this.run.score,
      cameraX: this.cameras.main.scrollX,
      frame: this.hero.animationFrame,
      bolts: this.bolts.positions,
      enemies: this.enemies.map((enemy) => ({ x: enemy.sprite.x, y: enemy.sprite.y })),
    });
  }

  private heroChest(): WorldPoint {
    return {
      x: this.hero.sprite.x,
      y: this.hero.sprite.y - this.hero.sprite.displayHeight * 0.5,
    };
  }

  private heroBounds(): Phaser.Geom.Rectangle {
    const body = this.hero.body;
    return new Phaser.Geom.Rectangle(body.x, body.y, body.width, body.height);
  }

  private resolveHeroContacts(): void {
    const bounds = this.heroBounds();
    this.triggers.fireTouched(bounds);
    for (const enemy of this.enemies) {
      if (enemy.isAlive && Phaser.Geom.Intersects.RectangleToRectangle(bounds, enemy.hurtArea()))
        this.resolveEnemyContact(enemy);
    }
  }

  private stepHero(actions: ActionSnapshot, deltaSeconds: number): void {
    const events = this.hero.step(actions, deltaSeconds);
    const { x, y } = this.hero.sprite;
    if (events.includes('jumped')) {
      this.dependencies.audio.play('jump');
      this.effects.footstepDust(x, y, 6);
    }
    if (events.includes('landed')) {
      if (this.hero.hardLanding) this.effects.hardLandingDust(x, this.hero.body.bottom);
      else this.effects.footstepDust(x, y, 10);
    }
    if (this.hero.grounded) this.run = resetStompChain(this.run);
  }

  private stepEnemies(deltaSeconds: number): void {
    const camera = this.cameras.main;
    for (const enemy of this.enemies) {
      enemy.update(this, this.hero.sprite.x, this.hero.sprite.y, deltaSeconds, camera);
      enemy.syncGlow();
      enemy.destroyIfFallen(this.worldHeight);
    }
    this.enemies = this.enemies.filter((enemy) => enemy.isAlive);
  }

  private startPosition(): WorldPoint {
    const start = entitiesOfType(this.level, 'playerStart')[0];
    if (start === undefined) throw new Error('Level has no player start');
    return cellFloor(start);
  }

  private createBlocks(): void {
    this.blockGroup = this.physics.add.staticGroup();
    const definitions = [
      ...entitiesOfType(this.level, 'powerBlock').map((entity) => ({
        entity,
        kind: 'rune' as const,
      })),
      ...entitiesOfType(this.level, 'breakableBlock').map((entity) => ({
        entity,
        kind: 'cracked' as const,
      })),
    ];
    for (const { entity, kind: startKind } of definitions) {
      if (this.collected.has(progressKey('shattered', entity.column, entity.row))) continue;
      const kind: BlockKind = this.collected.has(progressKey('spent', entity.column, entity.row))
        ? 'spent'
        : startKind;
      const center = cellCenter(entity);
      const image = this.blockGroup.create(
        center.x,
        center.y,
        forestKey(BLOCK_TEXTURES[kind]),
      ) as Phaser.Physics.Arcade.Image;
      image.setDepth(DEPTH.terrain + 1);
      const contents = entity.properties['contents'];
      const block: Block =
        typeof contents === 'string'
          ? { image, column: entity.column, row: entity.row, kind, contents }
          : { image, column: entity.column, row: entity.row, kind };
      image.setData('block', block);
      this.blocks.set(tileKey(entity.column, entity.row), block);
      if (kind === 'rune') this.effects.glow(center.x, center.y, 0xffc94a, 1.6, 0.25);
    }
  }

  private createEnemies(terrain: Phaser.Tilemaps.TilemapLayer): void {
    const behaviors = createDefaultEnemyBehaviors();
    for (const entity of entitiesOfType(this.level, 'enemy')) {
      const archetype = ENEMY_ARCHETYPES[String(entity.properties['enemyType'])];
      if (archetype === undefined) continue;
      const floor = cellFloor(entity);
      const parameters: EnemyParameters = entity.properties;
      const enemy = new EnemyActor(
        this,
        floor.x,
        floor.y,
        archetype,
        behaviors.create(archetype.behavior, parameters),
      );
      enemy.setDepth(DEPTH.enemies);
      this.physics.add.collider(enemy.sprite, terrain);
      this.physics.add.collider(enemy.sprite, this.blockGroup);
      this.enemies.push(enemy);
    }
  }

  private createPickups(): void {
    for (const entity of entitiesOfType(this.level, 'gem')) {
      const key = progressKey('gem', entity.column, entity.row);
      if (this.collected.has(key)) continue;
      const center = cellCenter(entity);
      const glow = this.effects.glow(center.x, center.y, 0x5cf2cf, 1.3, 0.45);
      const gem = this.add
        .image(center.x, center.y, forestKey('gem'))
        .setDepth(DEPTH.pickups)
        .setScale(0.8);
      this.tweens.add({
        targets: [gem, glow],
        y: center.y - 6,
        duration: 900,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
        delay: (entity.column * 120) % 900,
      });
      this.triggers.add(new Phaser.Geom.Rectangle(center.x - 18, center.y - 22, 36, 44), () => {
        gem.destroy();
        glow.destroy();
        this.collected.add(key);
        const livesBefore = this.run.lives;
        this.run = collectGem(RUN_RULES, this.run);
        this.effects.sparkle(center.x, center.y, 0x5cf2cf);
        this.dependencies.audio.play(this.run.lives > livesBefore ? 'powerUp' : 'gem');
      });
    }
    for (const entity of entitiesOfType(this.level, 'relic')) {
      const key = progressKey('relic', entity.column, entity.row);
      if (this.collected.has(key)) continue;
      const center = cellCenter(entity);
      const glow = this.effects.glow(center.x, center.y, 0xffc94a, 2.2, 0.55);
      const relic = this.add.image(center.x, center.y, forestKey('relic')).setDepth(DEPTH.pickups);
      this.tweens.add({
        targets: relic,
        angle: { from: -8, to: 8 },
        duration: 1200,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      this.triggers.add(new Phaser.Geom.Rectangle(center.x - 22, center.y - 24, 44, 48), () => {
        relic.destroy();
        glow.destroy();
        this.collected.add(key);
        this.run = collectRelic(RUN_RULES, this.run);
        this.effects.sparkle(center.x, center.y, 0xffc94a);
        this.effects.floatingScore(center.x, center.y, RUN_RULES.relicPoints);
        this.dependencies.audio.play('relic');
      });
    }
  }

  private createCheckpoints(): void {
    for (const entity of entitiesOfType(this.level, 'checkpoint')) {
      const floor = cellFloor(entity);
      const reached = this.checkpoint !== undefined && Math.abs(this.checkpoint.x - floor.x) < 1;
      const totem = this.add
        .image(floor.x, floor.y + ACTOR_FEET, forestKey(reached ? 'totemActive' : 'totem'))
        .setOrigin(0.5, 1)
        .setDepth(DEPTH.pickups);
      if (reached) {
        this.effects.glow(floor.x, floor.y - 70, 0xc8ff8f, 2.6, 0.5);
        continue;
      }
      this.triggers.add(new Phaser.Geom.Rectangle(floor.x - 28, floor.y - 128, 56, 128), () => {
        totem.setTexture(forestKey('totemActive'));
        this.effects.glow(floor.x, floor.y - 70, 0xc8ff8f, 2.6, 0.5);
        this.effects.sparkle(floor.x, floor.y - 70, 0xc8ff8f);
        this.checkpoint = floor;
        this.dependencies.audio.play('checkpoint');
      });
    }
  }

  private createGoal(): void {
    const goal = entitiesOfType(this.level, 'goal')[0];
    if (goal === undefined) return;
    const floor = cellFloor(goal);
    const base = floor.y + ACTOR_FEET + GATE_SINK;
    const doorY = base - GATE_DOOR_CENTER;
    this.add
      .image(floor.x, base, forestKey('gate'))
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.terrain - 1);
    const core = this.add
      .image(floor.x, doorY, forestKey('portalCore'))
      .setScale(0.95, 1.3)
      .setAlpha(0.55)
      .setDepth(DEPTH.terrain - 0.5)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({
      targets: core,
      scaleX: 1.02,
      scaleY: 1.22,
      alpha: 0.35,
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    this.effects.glow(floor.x, doorY, 0x7ff2e0, 3.4, 0.3);
    this.add
      .particles(floor.x, doorY, forestKey('glow'), {
        emitZone: { type: 'random', source: new Phaser.Geom.Ellipse(0, 0, 90, 180), quantity: 1 },
        lifespan: 1400,
        scale: { start: 0.16, end: 0 },
        speedY: { min: -30, max: -10 },
        tint: 0x9ffff0,
        blendMode: Phaser.BlendModes.ADD,
        frequency: 110,
      })
      .setDepth(DEPTH.terrain - 0.4);
    this.triggers.add(new Phaser.Geom.Rectangle(floor.x - 28, floor.y - 155, 56, 150), () => {
      this.enterGate(floor.x, floor.y, doorY);
    });
  }

  private queueBlockHit(image: Phaser.Physics.Arcade.Image): void {
    const block = image.getData('block') as Block | undefined;
    const body = this.hero.body;
    if (block === undefined || !body.touching.up) return;
    if (Math.abs((image.body as Phaser.Physics.Arcade.StaticBody).bottom - body.top) > 12) return;
    this.queuedBlockHits.push(block);
  }

  private hitNearestQueuedBlock(): void {
    if (this.queuedBlockHits.length === 0) return;
    const heroX = this.hero.sprite.x;
    const target = [...this.queuedBlockHits].sort(
      (a, b) => Math.abs(a.image.x - heroX) - Math.abs(b.image.x - heroX),
    )[0];
    this.queuedBlockHits = [];
    if (target !== undefined) this.hitBlock(target);
  }

  private hitBlock(block: Block): void {
    if (block.kind === 'spent') {
      this.dependencies.audio.play('bump');
      return;
    }
    if (block.kind === 'cracked' && isBig(this.run.power)) {
      this.shatter(block);
      return;
    }
    this.knockEnemiesAbove(block);
    this.tweens.add({
      targets: block.image,
      y: block.image.y - 14,
      duration: 70,
      yoyo: true,
      ease: 'Quad.easeOut',
    });
    if (block.kind === 'cracked') {
      this.dependencies.audio.play('bump');
      return;
    }
    this.spendRuneBlock(block);
  }

  private spendRuneBlock(block: Block): void {
    block.kind = 'spent';
    this.collected.add(progressKey('spent', block.column, block.row));
    block.image.setTexture(forestKey(BLOCK_TEXTURES.spent));
    if (block.contents === 'growPotion') {
      this.releasePowerUp(block, 'potion', 0xff4f7e, collectPowerUp);
      return;
    }
    if (block.contents === 'sparkOrb') {
      this.releasePowerUp(block, 'sparkOrb', 0xb98bff, collectSparkOrb);
      return;
    }
    this.popGemFrom(block);
  }

  private knockEnemiesAbove(block: Block): void {
    const blockTop = (block.image.body as Phaser.Physics.Arcade.StaticBody).top;
    for (const enemy of this.enemies) {
      const dx = Math.abs(enemy.sprite.x - block.image.x);
      const dy = Math.abs(enemy.body.bottom - blockTop);
      if (dx < TILE_SIZE * 0.8 && dy < 10) {
        enemy.knockOut();
        this.run = registerStomp(RUN_RULES, this.run);
        this.dependencies.audio.play('stomp');
      }
    }
  }

  private shatter(block: Block): void {
    const { x, y } = block.image;
    this.knockEnemiesAbove(block);
    this.blocks.delete(tileKey(block.column, block.row));
    this.collected.add(progressKey('shattered', block.column, block.row));
    block.image.destroy();
    this.run = addPoints(this.run, SHATTER_POINTS);
    this.dependencies.audio.play('breakBlock');
    this.effects.brickRubble(x, y);
  }

  private popGemFrom(block: Block): void {
    const x = block.image.x;
    const y = block.image.y - TILE_SIZE;
    this.effects.poppedGem(x, y);
    this.run = collectGem(RUN_RULES, this.run);
    this.dependencies.audio.play('gem');
    this.effects.floatingScore(x, y - 40, RUN_RULES.gemPoints);
  }

  private releasePowerUp(
    block: Block,
    texture: string,
    color: number,
    collect: (rules: typeof RUN_RULES, run: RunState) => RunState,
  ): void {
    this.dependencies.audio.play('powerAppear');
    this.homingPickups.release(block.image, texture, color, (x, y) => {
      const before = this.run.power;
      this.run = collect(RUN_RULES, this.run);
      this.absorbPowerUp(x, y, color, before);
    });
  }

  private absorbPowerUp(x: number, y: number, color: number, before: PowerLevel): void {
    this.effects.floatingScore(x, y, RUN_RULES.powerUpPoints);
    this.effects.sparkle(x, y, color);
    this.dependencies.audio.play('powerUp');
    if (before !== this.run.power) this.hero.setPower(this.run.power, true);
  }

  private castSpark(): void {
    if (!canCastSpark(this.run.power) || this.bolts.count + this.pendingCasts >= MAX_BOLTS) return;
    if (this.hero.isCasting) return;
    this.pendingCasts += 1;
    this.hero.playCastSwing((x, y, facing) => {
      this.pendingCasts -= 1;
      if (this.status !== 'playing' || !canCastSpark(this.run.power)) return;
      this.dependencies.audio.play('cast');
      this.bolts.fire(x, y, facing);
    });
  }

  private defeatEnemyWithBolt(enemy: EnemyActor): void {
    const points = stompPoints(RUN_RULES, 0) * enemy.archetype.stompPointsMultiplier;
    this.run = addPoints(this.run, points);
    this.effects.floatingScore(enemy.sprite.x, enemy.sprite.y - 40, points);
    enemy.knockOut();
    this.dependencies.audio.play('stomp');
  }

  private resolveEnemyContact(enemy: EnemyActor): void {
    if (!enemy.isAlive || this.status !== 'playing') return;
    if (this.isStomping(enemy)) {
      this.stomp(enemy);
      return;
    }
    if (this.hero.isInvulnerable) return;
    const outcome = takeDamage(this.run);
    if (outcome.outcome === 'defeated') {
      this.loseLife('fade');
      return;
    }
    this.run = outcome.state;
    this.hero.setPower(this.run.power, true);
    this.hero.makeInvulnerable();
    this.dependencies.audio.play('hurt');
  }

  private isStomping(enemy: EnemyActor): boolean {
    const hero = this.hero.body;
    return (
      this.hero.falling && hero.bottom - enemy.body.top <= STOMP_TOLERANCE + hero.velocity.y / 60
    );
  }

  private stomp(enemy: EnemyActor): void {
    const points =
      stompPoints(RUN_RULES, this.run.stompChain) * enemy.archetype.stompPointsMultiplier;
    this.run = registerStomp(RUN_RULES, this.run);
    this.effects.floatingScore(enemy.sprite.x, enemy.sprite.y - 40, points);
    enemy.squash();
    this.hero.bounce(this.actions.jump.held);
    this.dependencies.audio.play('stomp');
  }

  private loseLife(cause: DefeatCause): void {
    if (this.status !== 'playing') return;
    this.status = 'dying';
    this.dependencies.audio.stopMusic();
    this.dependencies.audio.play('defeat');
    if (cause === 'fade') this.effects.risingMist(this.hero.sprite.x, this.hero.sprite.y);
    const onVanished = (): void => {
      this.afterLifeLost();
    };
    if (cause === 'pit') this.hero.fallAway(onVanished);
    else this.hero.evaporate(onVanished);
  }

  private afterLifeLost(): void {
    this.run = loseLife(this.run, this.level.timeLimitSeconds);
    this.publishHud();
    if (isGameOver(this.run)) {
      this.dependencies.audio.play('gameOver');
      this.dependencies.bridge.toUi.emit('gameOver', { finalScore: this.run.score });
      this.time.delayedCall(3800, () => {
        this.scene.start(TITLE_RETURN_SCENE_KEY);
      });
      return;
    }
    this.dependencies.bridge.toUi.emit('lifeLost', { livesLeft: this.run.lives });
    this.cameras.main.fadeOut(400, 0, 0, 0);
    this.time.delayedCall(1400, () => {
      this.scene.restart(this.respawnData());
    });
  }

  private respawnData(): LevelSceneData {
    const collected = [...this.collected];
    return this.checkpoint === undefined
      ? { levelId: this.levelId, run: this.run, collected }
      : { levelId: this.levelId, run: this.run, checkpoint: this.checkpoint, collected };
  }

  private enterGate(gateX: number, floorY: number, doorY: number): void {
    if (this.status !== 'playing') return;
    this.status = 'clearing';
    this.dependencies.audio.stopMusic();
    this.dependencies.audio.play('levelClear');
    this.hero.celebrateAt(gateX, floorY, () => {
      this.run = completeLevel(RUN_RULES, this.run);
      this.publishHud();
      this.dependencies.bridge.toUi.emit('levelCompleted', {
        position: { world: this.level.world, level: this.levelNumber() },
        score: this.run.score,
      });
      this.celebrateClear(gateX, doorY);
      this.time.delayedCall(CONTINUE_DELAY_SECONDS * 1000, () => {
        this.waitForContinue();
      });
    });
  }

  private celebrateClear(gateX: number, doorY: number): void {
    this.hero.playCastSwing((x, y) => {
      this.effects.sparkle(x, y, CELEBRATION_TINTS[0]);
    });
    let bursts = 0;
    this.time.addEvent({
      delay: 360,
      loop: true,
      callback: () => {
        bursts += 1;
        const tint = CELEBRATION_TINTS[Phaser.Math.Between(0, CELEBRATION_TINTS.length - 1)];
        this.effects.sparkle(
          gateX + Phaser.Math.Between(-220, 220),
          doorY - Phaser.Math.Between(80, 260),
          tint ?? CELEBRATION_TINTS[0],
        );
        if (bursts <= CELEBRATION_CHIMES) this.dependencies.audio.play('gem');
      },
    });
    this.effects.celebrationRain(gateX, doorY - 340, CELEBRATION_TINTS);
  }

  private waitForContinue(): void {
    let done = false;
    const proceed = (): void => {
      if (done) return;
      done = true;
      this.input.keyboard?.off(Phaser.Input.Keyboard.Events.ANY_KEY_DOWN, proceed);
      this.input.off(Phaser.Input.Events.POINTER_DOWN, proceed);
      this.startNextLevel();
    };
    this.input.keyboard?.on(Phaser.Input.Keyboard.Events.ANY_KEY_DOWN, proceed);
    this.input.on(Phaser.Input.Events.POINTER_DOWN, proceed);
    this.dependencies.bridge.toUi.emit('continueReady', {});
  }

  private startNextLevel(): void {
    const ids = this.dependencies.levels.levelIds;
    const next = ids[ids.indexOf(this.levelId) + 1];
    if (next === undefined) {
      this.scene.start(TITLE_RETURN_SCENE_KEY);
      return;
    }
    const data: LevelSceneData = { levelId: next, run: { ...this.run, secondsLeft: 0 } };
    this.scene.restart(data);
  }

  private levelNumber(): number {
    const match = /-l(\d+)$/.exec(this.levelId);
    return match?.[1] === undefined ? 1 : Number(match[1]);
  }

  private publishHud(): void {
    const snapshot: HudSnapshot = {
      world: this.level.world,
      levelNameKey: this.level.nameKey,
      score: this.run.score,
      gems: this.run.gems,
      lives: this.run.lives,
      secondsLeft: Math.ceil(this.run.secondsLeft),
      power: this.run.power,
    };
    const key = JSON.stringify(snapshot);
    if (key === this.lastHudKey) return;
    this.lastHudKey = key;
    this.dependencies.bridge.toUi.emit('hudUpdated', snapshot);
  }
}
