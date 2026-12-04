import Phaser from 'phaser';
import type { InputSource } from '../../../../application/ports/InputSource.ts';
import {
  GAME_ACTIONS,
  idleSnapshot,
  type ActionSnapshot,
} from '../../../../domain/input/GameAction.ts';
import { createDefaultEnemyBehaviors } from '../../../../domain/enemies/enemyRegistry.ts';
import type { EnemyParameters } from '../../../../domain/enemies/EnemyBehavior.ts';
import {
  TILE_SIZE,
  entitiesOfType,
  isSolid,
  type LevelDefinition,
  type LevelEntity,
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
import { ForestBackdrop, addFireflies } from '../forest/ForestBackdrop.ts';
import { TERRAIN_KEY, forestKey } from '../forest/forestArt.ts';
import { ENEMY_ARCHETYPES, EnemyActor, type GroundProbe } from './EnemyActor.ts';
import { BLOCK_FEET_DROP, FEET_DROP, Hero, LOG_FEET_DROP } from './Hero.ts';
import { DEPTH, GROUND_INSET, addLevelDecor } from './levelDecor.ts';
import { GAME_FONT_FAMILY } from '../../../gameFont.ts';

const ONE_WAY_FIRST_TILE = 12;

export const LEVEL_SCENE_KEY = 'level';
export const TITLE_RETURN_SCENE_KEY = 'title';

export interface LevelSceneData {
  readonly levelId: string;
  readonly run: RunState;
  readonly checkpoint?: { readonly x: number; readonly y: number };
  readonly collected?: readonly string[];
}

type Status = 'playing' | 'dying' | 'clearing';
type BlockKind = 'rune' | 'cracked' | 'spent';

interface Bolt {
  readonly image: Phaser.Physics.Arcade.Image;
  readonly direction: number;
  age: number;
}

const MAX_BOLTS = 2;
const BOLT_SPEED = 620;
const BOLT_GRAVITY = 2600;
const BOLT_BOUNCE = 480;
const BOLT_LIFETIME = 2.4;

interface Homing {
  readonly image: Phaser.GameObjects.Image;
  readonly glow: Phaser.GameObjects.Image;
  readonly onCollect: (x: number, y: number) => void;
  speed: number;
  active: boolean;
}

const HOMING_START_SPEED = 260;
const HOMING_ACCELERATION = 2600;
const HOMING_MAX_SPEED = 2400;
const HOMING_CATCH_DISTANCE = 34;

interface Trigger {
  readonly area: Phaser.Geom.Rectangle;
  readonly onTouch: () => void;
}

interface Block {
  readonly image: Phaser.Physics.Arcade.Image;
  readonly column: number;
  readonly row: number;
  kind: BlockKind;
  readonly contents?: string;
}

const keepPendingEdges = (pending: ActionSnapshot, latest: ActionSnapshot): ActionSnapshot =>
  Object.fromEntries(
    GAME_ACTIONS.map((action) => [
      action,
      {
        held: latest[action].held,
        pressed: pending[action].pressed || latest[action].pressed,
        released: pending[action].released || latest[action].released,
      },
    ]),
  ) as ActionSnapshot;

const withoutEdges = (actions: ActionSnapshot): ActionSnapshot =>
  Object.fromEntries(
    Object.entries(actions).map(([action, state]) => [
      action,
      { held: state.held, pressed: false, released: false },
    ]),
  ) as ActionSnapshot;
const STOMP_TOLERANCE = 18;

const cellKey = (kind: string, column: number, row: number): string =>
  `${kind}:${String(column)}:${String(row)}`;

const cellCenter = (entity: LevelEntity): { x: number; y: number } => ({
  x: entity.column * TILE_SIZE + TILE_SIZE / 2,
  y: entity.row * TILE_SIZE + TILE_SIZE / 2,
});

const cellFloor = (entity: LevelEntity): { x: number; y: number } => ({
  x: entity.column * TILE_SIZE + TILE_SIZE / 2,
  y: (entity.row + 1) * TILE_SIZE,
});

export class LevelScene extends Phaser.Scene implements GroundProbe {
  private readonly dependencies: SceneServices;
  private level!: LevelDefinition;
  private levelId = '';
  private run!: RunState;
  private status: Status = 'playing';
  private hero!: Hero;
  private inputSource!: InputSource;
  private backdrop!: ForestBackdrop;
  private enemies: EnemyActor[] = [];
  private blocks = new Map<string, Block>();
  private blockGroup!: Phaser.Physics.Arcade.StaticGroup;
  private bumpCandidates: Block[] = [];
  private triggers: Trigger[] = [];
  private homing: Homing[] = [];
  private bolts: Bolt[] = [];
  private pendingCasts = 0;
  private boltGroup!: Phaser.Physics.Arcade.Group;
  private checkpoint: { readonly x: number; readonly y: number } | undefined;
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
    this.bumpCandidates = [];
    this.triggers = [];
    this.homing = [];
    this.bolts = [];
    this.pendingCasts = 0;
    this.lastHudKey = '';
  }

  create(): void {
    const loaded = this.dependencies.levels.load(this.levelId);
    if (!loaded.ok) throw new Error(loaded.error);
    this.level = loaded.value;
    const worldWidth = this.level.columns * TILE_SIZE;
    this.worldHeight = this.level.rows * TILE_SIZE;
    this.backdrop = new ForestBackdrop(this);
    addLevelDecor(this, this.level);
    const terrain = this.createTerrain();
    this.createBlocks();
    this.boltGroup = this.physics.add.group({ allowGravity: false });
    this.physics.add.collider(this.boltGroup, terrain);
    this.physics.add.collider(this.boltGroup, this.blockGroup);
    const start = this.checkpoint ?? this.startPosition();
    this.hero = new Hero(this, start.x, start.y, MOVEMENT_TUNING, this.run.power);
    this.hero.setSurfaceDrop((x, y) => {
      const column = Math.floor(x / TILE_SIZE);
      const row = Math.floor((y + 4) / TILE_SIZE);
      if (this.blocks.has(`${String(column)}:${String(row)}`)) return BLOCK_FEET_DROP;
      const tile = terrain.getTileAt(column, row) as Phaser.Tilemaps.Tile | null;
      return (tile?.index ?? -1) >= ONE_WAY_FIRST_TILE ? LOG_FEET_DROP : FEET_DROP;
    });
    this.hero.sprite.setDepth(DEPTH.hero);
    this.createEnemies(terrain);
    this.createPickups();
    this.createGoal();
    this.physics.add.collider(this.hero.sprite, terrain);
    this.physics.add.collider(this.hero.sprite, this.blockGroup, (_hero, block) => {
      this.considerBump(block as Phaser.Physics.Arcade.Image);
    });
    addFireflies(this, worldWidth, this.worldHeight, 0xd8ff9a).setDepth(DEPTH.effects);
    this.add
      .image(0, 0, forestKey('vignette'))
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(DEPTH.vignette);
    this.physics.world.setBounds(0, 0, worldWidth, this.worldHeight + 400);
    this.physics.world.setBoundsCollision(true, true, false, false);
    this.hero.body.setCollideWorldBounds(true);
    const camera = this.cameras.main;
    camera.setBounds(0, 0, worldWidth, this.worldHeight);
    camera.startFollow(this.hero.sprite, true, 0.12, 0.1, 0, 80);
    camera.setDeadzone(140, 140);
    camera.fadeIn(350, 0, 0, 0);
    this.inputSource = this.dependencies.input;
    this.inputSource.poll();
    this.actions = idleSnapshot();
    const world = this.physics.world;
    world.on(Phaser.Physics.Arcade.Events.WORLD_STEP, this.fixedStep);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off(Phaser.Scenes.Events.RESUME);
      world.off(Phaser.Physics.Arcade.Events.WORLD_STEP, this.fixedStep);
    });
    this.events.on(Phaser.Scenes.Events.RESUME, () => {
      this.inputSource.poll();
    });
    this.dependencies.audio.playMusic('forest');
    this.dependencies.bridge.toUi.emit('screenChanged', { screen: 'level' });
    this.emitHud();
  }

  override update(time: number): void {
    this.backdrop.scrollTo(this.cameras.main.scrollX, time);
    this.actions = keepPendingEdges(this.actions, this.inputSource.poll());
    if (this.status === 'playing' && this.actions.pause.pressed) {
      this.dependencies.audio.play('pause');
      this.dependencies.bridge.toUi.emit('pauseRequested', {});
    }
    this.hero.syncGlow();
    this.emitHud();
    this.dependencies.reportHero?.({
      x: this.hero.sprite.x,
      y: this.hero.sprite.y,
      grounded: this.hero.grounded,
      state: this.status,
      power: this.run.power,
      score: this.run.score,
      cameraX: this.cameras.main.scrollX,
      frame: this.hero.animationFrame,
      bolts: this.bolts.map((bolt) => ({
        x: Math.round(bolt.image.x),
        y: Math.round(bolt.image.y),
      })),
      enemies: this.enemies.map((enemy) => ({ x: enemy.sprite.x, y: enemy.sprite.y })),
    });
  }

  private readonly fixedStep = (deltaSeconds: number): void => {
    if (this.status !== 'playing') return;
    const actions = this.actions;
    this.actions = withoutEdges(actions);
    this.stepHero(actions, deltaSeconds);
    if (actions.attack.pressed) this.castSpark();
    this.stepBolts(deltaSeconds);
    this.stepHoming(deltaSeconds);
    this.resolveBump();
    this.stepEnemies(deltaSeconds);
    this.checkContacts();
    this.run = tickClock(this.run, deltaSeconds);
    if (this.run.secondsLeft <= 0) this.defeat();
    if (this.hero.sprite.y > this.worldHeight + 60) this.defeat();
    this.hero.body.resetFlags();
    for (const enemy of this.enemies) enemy.body.resetFlags();
  };

  private addTrigger(area: Phaser.Geom.Rectangle, onTouch: () => void): void {
    this.triggers.push({ area, onTouch });
  }

  private checkContacts(): void {
    const body = this.hero.body;
    const heroArea = new Phaser.Geom.Rectangle(body.x, body.y, body.width, body.height);
    const touched = this.triggers.filter((trigger) =>
      Phaser.Geom.Intersects.RectangleToRectangle(heroArea, trigger.area),
    );
    if (touched.length > 0) {
      this.triggers = this.triggers.filter((trigger) => !touched.includes(trigger));
      for (const trigger of touched) trigger.onTouch();
    }
    for (const enemy of this.enemies) {
      if (enemy.isAlive && Phaser.Geom.Intersects.RectangleToRectangle(heroArea, enemy.hurtArea()))
        this.touchEnemy(enemy);
    }
  }

  isSolidAt(worldX: number, worldY: number): boolean {
    const column = Math.floor(worldX / TILE_SIZE);
    const row = Math.floor(worldY / TILE_SIZE);
    return isSolid(this.level, column, row) || this.blocks.has(`${String(column)}:${String(row)}`);
  }

  private stepHero(actions: ActionSnapshot, deltaSeconds: number): void {
    const events = this.hero.step(actions, deltaSeconds);
    if (events.includes('jumped')) {
      this.dependencies.audio.play('jump');
      this.dust(6);
    }
    if (events.includes('landed')) this.dust(10);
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

  private createTerrain(): Phaser.Tilemaps.TilemapLayer {
    const rows = Array.from({ length: this.level.rows }, (_, row) =>
      Array.from(
        { length: this.level.columns },
        (_, column) => (this.level.terrain[row * this.level.columns + column] ?? 0) - 1,
      ),
    );
    const map = this.make.tilemap({ data: rows, tileWidth: TILE_SIZE, tileHeight: TILE_SIZE });
    const tileset = map.addTilesetImage(TERRAIN_KEY, TERRAIN_KEY, TILE_SIZE, TILE_SIZE, 0, 0);
    if (tileset === null) throw new Error('Terrain tileset failed to load');
    const layer = map.createLayer(0, tileset, 0, 0);
    if (!(layer instanceof Phaser.Tilemaps.TilemapLayer))
      throw new Error('Terrain layer failed to build');
    layer.setCollisionByExclusion([-1]);
    layer.forEachTile((tile) => {
      if (tile.index >= ONE_WAY_FIRST_TILE) tile.setCollision(false, false, true, false);
    });
    layer.setDepth(DEPTH.terrain);
    return layer;
  }

  private startPosition(): { x: number; y: number } {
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
    for (const definition of definitions) {
      const { entity } = definition;
      if (this.collected.has(cellKey('shattered', entity.column, entity.row))) continue;
      const kind: BlockKind = this.collected.has(cellKey('spent', entity.column, entity.row))
        ? 'spent'
        : definition.kind;
      const center = cellCenter(entity);
      const textures: Record<BlockKind, string> = {
        rune: 'runeBlock',
        cracked: 'crackedBlock',
        spent: 'spentBlock',
      };
      const image = this.blockGroup.create(
        center.x,
        center.y,
        forestKey(textures[kind]),
      ) as Phaser.Physics.Arcade.Image;
      image.setDepth(DEPTH.terrain + 1);
      const contents = entity.properties['contents'];
      const block: Block =
        typeof contents === 'string'
          ? { image, column: entity.column, row: entity.row, kind, contents }
          : { image, column: entity.column, row: entity.row, kind };
      image.setData('block', block);
      this.blocks.set(`${String(entity.column)}:${String(entity.row)}`, block);
      if (kind === 'rune') this.addGlow(center.x, center.y, 0xffc94a, 1.6, 0.25);
    }
  }

  private createEnemies(terrain: Phaser.Tilemaps.TilemapLayer): void {
    const registry = createDefaultEnemyBehaviors();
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
        registry.create(archetype.behavior, parameters),
      );
      enemy.setDepth(DEPTH.enemies);
      this.physics.add.collider(enemy.sprite, terrain);
      this.physics.add.collider(enemy.sprite, this.blockGroup);
      this.enemies.push(enemy);
    }
  }

  private createPickups(): void {
    for (const entity of entitiesOfType(this.level, 'gem')) {
      const key = cellKey('gem', entity.column, entity.row);
      if (this.collected.has(key)) continue;
      const center = cellCenter(entity);
      const glow = this.addGlow(center.x, center.y, 0x5cf2cf, 1.3, 0.45);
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
      this.addTrigger(new Phaser.Geom.Rectangle(center.x - 18, center.y - 22, 36, 44), () => {
        gem.destroy();
        glow.destroy();
        this.collected.add(key);
        const livesBefore = this.run.lives;
        this.run = collectGem(RUN_RULES, this.run);
        this.sparkle(center.x, center.y, 0x5cf2cf);
        this.dependencies.audio.play(this.run.lives > livesBefore ? 'powerUp' : 'gem');
      });
    }
    for (const entity of entitiesOfType(this.level, 'relic')) {
      const key = cellKey('relic', entity.column, entity.row);
      if (this.collected.has(key)) continue;
      const center = cellCenter(entity);
      const glow = this.addGlow(center.x, center.y, 0xffc94a, 2.2, 0.55);
      const relic = this.add.image(center.x, center.y, forestKey('relic')).setDepth(DEPTH.pickups);
      this.tweens.add({
        targets: relic,
        angle: { from: -8, to: 8 },
        duration: 1200,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      this.addTrigger(new Phaser.Geom.Rectangle(center.x - 22, center.y - 24, 44, 48), () => {
        relic.destroy();
        glow.destroy();
        this.collected.add(key);
        this.run = collectRelic(RUN_RULES, this.run);
        this.sparkle(center.x, center.y, 0xffc94a);
        this.popScore(center.x, center.y, RUN_RULES.relicPoints);
        this.dependencies.audio.play('relic');
      });
    }
    for (const entity of entitiesOfType(this.level, 'checkpoint')) {
      const floor = cellFloor(entity);
      const reached = this.checkpoint !== undefined && Math.abs(this.checkpoint.x - floor.x) < 1;
      const totem = this.add
        .image(floor.x, floor.y + GROUND_INSET, forestKey(reached ? 'totemActive' : 'totem'))
        .setOrigin(0.5, 1)
        .setDepth(DEPTH.pickups);
      if (reached) this.addGlow(floor.x, floor.y - 70, 0xc8ff8f, 2.6, 0.5);
      if (reached) continue;
      this.addTrigger(new Phaser.Geom.Rectangle(floor.x - 28, floor.y - 128, 56, 128), () => {
        totem.setTexture(forestKey('totemActive'));
        this.addGlow(floor.x, floor.y - 70, 0xc8ff8f, 2.6, 0.5);
        this.sparkle(floor.x, floor.y - 70, 0xc8ff8f);
        this.checkpoint = floor;
        this.dependencies.audio.play('checkpoint');
      });
    }
  }

  private createGoal(): void {
    const goal = entitiesOfType(this.level, 'goal')[0];
    if (goal === undefined) return;
    const floor = cellFloor(goal);
    const core = this.add
      .image(floor.x, floor.y - 96, forestKey('portalCore'))
      .setDepth(DEPTH.pickups - 1)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({
      targets: core,
      scaleX: 1.08,
      scaleY: 0.96,
      alpha: 0.75,
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    this.addGlow(floor.x, floor.y - 96, 0x7ff2e0, 4, 0.35);
    this.add
      .image(floor.x, floor.y + GROUND_INSET, forestKey('portal'))
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.pickups);
    this.add
      .particles(floor.x, floor.y - 96, forestKey('glow'), {
        emitZone: { type: 'edge', source: new Phaser.Geom.Ellipse(0, 0, 100, 140), quantity: 24 },
        lifespan: 900,
        scale: { start: 0.2, end: 0 },
        speed: { min: 10, max: 30 },
        tint: 0x9ffff0,
        blendMode: Phaser.BlendModes.ADD,
        frequency: 60,
      })
      .setDepth(DEPTH.pickups + 1);
    this.addTrigger(new Phaser.Geom.Rectangle(floor.x - 28, floor.y - 155, 56, 150), () => {
      this.clearLevel(floor.x);
    });
  }

  private considerBump(image: Phaser.Physics.Arcade.Image): void {
    const block = image.getData('block') as Block | undefined;
    const body = this.hero.body;
    if (block === undefined || !body.touching.up) return;
    if (Math.abs((image.body as Phaser.Physics.Arcade.StaticBody).bottom - body.top) > 12) return;
    this.bumpCandidates.push(block);
  }

  private resolveBump(): void {
    if (this.bumpCandidates.length === 0) return;
    const heroX = this.hero.sprite.x;
    const target = [...this.bumpCandidates].sort(
      (a, b) => Math.abs(a.image.x - heroX) - Math.abs(b.image.x - heroX),
    )[0];
    this.bumpCandidates = [];
    if (target !== undefined) this.bump(target);
  }

  private bump(block: Block): void {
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
    block.kind = 'spent';
    this.collected.add(cellKey('spent', block.column, block.row));
    block.image.setTexture(forestKey('spentBlock'));
    if (block.contents === 'growPotion') {
      this.spawnPotion(block);
      return;
    }
    if (block.contents === 'sparkOrb') {
      this.spawnSparkOrb(block);
      return;
    }
    this.popGem(block.image.x, block.image.y - TILE_SIZE);
  }

  private knockEnemiesAbove(block: Block): void {
    for (const enemy of this.enemies) {
      const dx = Math.abs(enemy.sprite.x - block.image.x);
      const dy = Math.abs(
        enemy.body.bottom - (block.image.body as Phaser.Physics.Arcade.StaticBody).top,
      );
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
    this.blocks.delete(`${String(block.column)}:${String(block.row)}`);
    this.collected.add(cellKey('shattered', block.column, block.row));
    block.image.destroy();
    this.run = addPoints(this.run, 50);
    this.dependencies.audio.play('breakBlock');
    for (const [dx, dy] of [
      [-1, -1],
      [1, -1],
      [-1, 0],
      [1, 0],
    ] as const) {
      const shard = this.add
        .image(x + dx * 14, y + dy * 14, forestKey('shard'))
        .setDepth(DEPTH.effects);
      this.tweens.add({ targets: shard, x: shard.x + dx * 140, duration: 800, ease: 'Linear' });
      this.tweens.add({
        targets: shard,
        y: { from: shard.y, to: shard.y + 500 },
        angle: dx * 540,
        duration: 800,
        ease: (progress: number) => -1.6 * progress + 2.6 * progress * progress,
        onComplete: () => {
          shard.destroy();
        },
      });
    }
  }

  private popGem(x: number, y: number): void {
    const gem = this.add
      .image(x, y + 20, forestKey('gem'))
      .setDepth(DEPTH.effects)
      .setScale(0.8);
    this.tweens.add({
      targets: gem,
      y: y - 70,
      scaleX: { from: 0.8, to: -0.8 },
      duration: 320,
      ease: 'Quad.easeOut',
      yoyo: true,
      onComplete: () => {
        gem.destroy();
      },
    });
    this.run = collectGem(RUN_RULES, this.run);
    this.dependencies.audio.play('gem');
    this.popScore(x, y - 40, RUN_RULES.gemPoints);
  }

  private spawnPotion(block: Block): void {
    this.releaseHoming(block, 'potion', 0xff4f7e, (x, y) => {
      const before = this.run.power;
      this.run = collectPowerUp(RUN_RULES, this.run);
      this.celebrate(x, y, 0xff4f7e, before);
    });
  }

  private spawnSparkOrb(block: Block): void {
    this.releaseHoming(block, 'sparkOrb', 0xb98bff, (x, y) => {
      const before = this.run.power;
      this.run = collectSparkOrb(RUN_RULES, this.run);
      this.celebrate(x, y, 0xb98bff, before);
    });
  }

  private celebrate(x: number, y: number, color: number, before: PowerLevel): void {
    this.popScore(x, y, RUN_RULES.powerUpPoints);
    this.sparkle(x, y, color);
    this.dependencies.audio.play('powerUp');
    if (before !== this.run.power) this.hero.setPower(this.run.power, true);
  }

  private releaseHoming(
    block: Block,
    texture: string,
    color: number,
    onCollect: (x: number, y: number) => void,
  ): void {
    this.dependencies.audio.play('powerAppear');
    const { x, y } = block.image;
    const glow = this.addGlow(x, y, color, 1.8, 0.6);
    const image = this.add.image(x, y, forestKey(texture)).setDepth(DEPTH.terrain - 1);
    const item: Homing = { image, glow, onCollect, speed: HOMING_START_SPEED, active: false };
    this.homing.push(item);
    this.tweens.add({
      targets: [image, glow],
      y: y - TILE_SIZE,
      duration: 420,
      ease: 'Back.easeOut',
      onComplete: () => {
        image.setDepth(DEPTH.effects);
        item.active = true;
      },
    });
    this.tweens.add({ targets: image, angle: 360, duration: 1400, repeat: -1 });
  }

  private stepHoming(deltaSeconds: number): void {
    const targetX = this.hero.sprite.x;
    const targetY = this.hero.sprite.y - this.hero.sprite.displayHeight * 0.5;
    for (const item of this.homing) {
      if (!item.active) continue;
      const dx = targetX - item.image.x;
      const dy = targetY - item.image.y;
      const distance = Math.hypot(dx, dy);
      if (distance < HOMING_CATCH_DISTANCE) {
        item.active = false;
        item.image.destroy();
        item.glow.destroy();
        item.onCollect(targetX, targetY);
        continue;
      }
      item.speed = Math.min(HOMING_MAX_SPEED, item.speed + HOMING_ACCELERATION * deltaSeconds);
      const travel = Math.min(distance, item.speed * deltaSeconds);
      const x = item.image.x + (dx / distance) * travel;
      const y = item.image.y + (dy / distance) * travel + Math.sin(item.image.angle / 30) * 1.5;
      item.image.setPosition(x, y);
      item.glow.setPosition(x, y);
    }
    this.homing = this.homing.filter((item) => item.image.active);
  }

  private castSpark(): void {
    if (!canCastSpark(this.run.power) || this.bolts.length + this.pendingCasts >= MAX_BOLTS) return;
    if (this.hero.isCasting) return;
    this.pendingCasts += 1;
    this.hero.castPose((x, y, facing) => {
      this.pendingCasts -= 1;
      if (this.status === 'playing' && canCastSpark(this.run.power)) this.releaseBolt(x, y, facing);
    });
  }

  private releaseBolt(x: number, y: number, facing: -1 | 1): void {
    this.dependencies.audio.play('cast');
    const bolt = this.boltGroup.create(x, y, forestKey('bolt')) as Phaser.Physics.Arcade.Image;
    bolt.setDepth(DEPTH.effects).setBlendMode(Phaser.BlendModes.ADD);
    const body = bolt.body as Phaser.Physics.Arcade.Body;
    body.setCircle(10, 6, 6);
    body.setAllowGravity(true);
    body.setGravityY(BOLT_GRAVITY);
    body.setVelocity(facing * BOLT_SPEED, 240);
    this.bolts.push({ image: bolt, direction: facing, age: 0 });
    this.sparkle(x, y, 0xfff2b0);
  }

  private stepBolts(deltaSeconds: number): void {
    for (const bolt of this.bolts) {
      bolt.age += deltaSeconds;
      const body = bolt.image.body as Phaser.Physics.Arcade.Body;
      if (body.blocked.down) body.setVelocityY(-BOLT_BOUNCE);
      body.setVelocityX(bolt.direction * BOLT_SPEED);
      bolt.image.angle += bolt.direction * 18;
      const view = this.cameras.main.worldView;
      const offScreen = bolt.image.x < view.left - 40 || bolt.image.x > view.right + 40;
      if (body.blocked.left || body.blocked.right || offScreen || bolt.age > BOLT_LIFETIME) {
        this.popBolt(bolt);
        continue;
      }
      const area = new Phaser.Geom.Rectangle(body.x, body.y, body.width, body.height);
      const target = this.enemies.find(
        (enemy) =>
          enemy.isAlive && Phaser.Geom.Intersects.RectangleToRectangle(area, enemy.hurtArea()),
      );
      if (target !== undefined) {
        const points = stompPoints(RUN_RULES, 0) * target.archetype.stompPointsMultiplier;
        this.run = addPoints(this.run, points);
        this.popScore(target.sprite.x, target.sprite.y - 40, points);
        target.knockOut();
        this.dependencies.audio.play('stomp');
        this.popBolt(bolt);
      }
      body.resetFlags();
    }
    this.bolts = this.bolts.filter((bolt) => bolt.image.active);
  }

  private popBolt(bolt: Bolt): void {
    this.sparkle(bolt.image.x, bolt.image.y, 0xb98bff);
    bolt.image.destroy();
  }

  private touchEnemy(enemy: EnemyActor): void {
    if (!enemy.isAlive || this.status !== 'playing') return;
    const hero = this.hero.body;
    const stomping =
      this.hero.falling && hero.bottom - enemy.body.top <= STOMP_TOLERANCE + hero.velocity.y / 60;
    if (stomping) {
      const points =
        stompPoints(RUN_RULES, this.run.stompChain) * enemy.archetype.stompPointsMultiplier;
      this.run = registerStomp(RUN_RULES, this.run);
      this.popScore(enemy.sprite.x, enemy.sprite.y - 40, points);
      enemy.squash();
      this.hero.bounce(this.actions.jump.held);
      this.dependencies.audio.play('stomp');
      return;
    }
    if (this.hero.isInvulnerable) return;
    const outcome = takeDamage(this.run);
    if (outcome.outcome === 'defeated') {
      this.defeat();
      return;
    }
    this.run = outcome.state;
    this.hero.setPower(this.run.power, true);
    this.hero.makeInvulnerable();
    this.dependencies.audio.play('hurt');
  }

  private defeat(): void {
    if (this.status !== 'playing') return;
    this.status = 'dying';
    this.dependencies.audio.stopMusic();
    this.dependencies.audio.play('defeat');
    this.hero.playDefeat(() => {
      this.run = loseLife(this.run, this.level.timeLimitSeconds);
      this.emitHud();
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
        const collected = [...this.collected];
        const data: LevelSceneData =
          this.checkpoint === undefined
            ? { levelId: this.levelId, run: this.run, collected }
            : { levelId: this.levelId, run: this.run, checkpoint: this.checkpoint, collected };
        this.scene.restart(data);
      });
    });
  }

  private clearLevel(portalX: number): void {
    if (this.status !== 'playing') return;
    this.status = 'clearing';
    this.dependencies.audio.stopMusic();
    this.dependencies.audio.play('levelClear');
    this.hero.walkInto(portalX, () => {
      this.run = completeLevel(RUN_RULES, this.run);
      this.emitHud();
      this.dependencies.bridge.toUi.emit('levelCompleted', {
        position: { world: this.level.world, level: this.levelNumber() },
        score: this.run.score,
      });
      this.time.delayedCall(4200, () => {
        this.advance();
      });
    });
  }

  private advance(): void {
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

  private emitHud(): void {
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

  private addGlow(
    x: number,
    y: number,
    tint: number,
    scale: number,
    alpha: number,
  ): Phaser.GameObjects.Image {
    return this.add
      .image(x, y, forestKey('glow'))
      .setTint(tint)
      .setScale(scale)
      .setAlpha(alpha)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.pickups - 2);
  }

  private dust(amount: number): void {
    const { x, y } = this.hero.sprite;
    const puff = this.add
      .particles(x, y - 4, forestKey('glow'), {
        speedX: { min: -140, max: 140 },
        speedY: { min: -60, max: -10 },
        lifespan: 420,
        scale: { start: 0.35, end: 0.05 },
        alpha: { start: 0.55, end: 0 },
        tint: 0xc9e6b0,
        emitting: false,
      })
      .setDepth(DEPTH.effects);
    puff.explode(amount);
    this.time.delayedCall(500, () => {
      puff.destroy();
    });
  }

  private sparkle(x: number, y: number, tint: number): void {
    const emitter = this.add
      .particles(x, y, forestKey('glow'), {
        speed: { min: 80, max: 260 },
        lifespan: 520,
        scale: { start: 0.35, end: 0 },
        tint,
        blendMode: Phaser.BlendModes.ADD,
        emitting: false,
      })
      .setDepth(DEPTH.effects);
    emitter.explode(16);
    this.time.delayedCall(700, () => {
      emitter.destroy();
    });
  }

  private popScore(x: number, y: number, points: number): void {
    const text = this.add
      .text(x, y, String(points), {
        fontFamily: GAME_FONT_FAMILY,
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#FFF4C8',
        stroke: '#05110C',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.effects);
    this.tweens.add({
      targets: text,
      y: y - 60,
      alpha: 0,
      duration: 800,
      ease: 'Quad.easeOut',
      onComplete: () => {
        text.destroy();
      },
    });
  }
}
