import Phaser from 'phaser';
import type { InputSource } from '../../../application/ports/InputSource.ts';
import { GAME_TITLE } from '../../../domain/gameInfo.ts';
import type { ActionSnapshot } from '../../../domain/input/GameAction.ts';
import { createRunState } from '../../../domain/run/RunState.ts';
import type { LocaleCode } from '../../../domain/settings/LocaleCode.ts';
import type { Unsubscribe } from '../../bridge/TypedEventBus.ts';
import type { SceneServices } from '../GameHandle.ts';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH, MAX_VIEW_WIDTH } from '../displayConfig.ts';
import {
  ForestBackdrop,
  addFireflies,
  addViewVignette,
  onViewResize,
} from './forest/ForestBackdrop.ts';
import { TERRAIN_KEY, forestKey } from './forest/forestArt.ts';
import { GAME_FONT_FAMILY } from '../../gameFont.ts';
import { HeroAvatar } from './level/HeroAvatar.ts';
import { LEVEL_SCENE_KEY, type LevelSceneData } from './level/LevelScene.ts';
import { SpeechBubble } from './title/SpeechBubble.ts';

export const TITLE_SCENE_KEY = 'title';

const STARTING_LIVES = 3;
const DRIFT_SPEED = 26;
const GROUND_TOP = LOGICAL_HEIGHT - 128;
const GROUND_LEFT = (LOGICAL_WIDTH - MAX_VIEW_WIDTH) / 2;
const TITLE_FONT = GAME_FONT_FAMILY;
const SPEECH_TIP = { x: 706, y: GROUND_TOP - 104 } as const;

const anyPressed = (actions: ActionSnapshot): boolean =>
  Object.values(actions).some((action) => action.pressed);

const startPressed = (actions: ActionSnapshot): boolean =>
  actions.jump.pressed || actions.pause.pressed;

export class TitleScene extends Phaser.Scene {
  private readonly dependencies: SceneServices;
  private backdrop!: ForestBackdrop;
  private inputSource!: InputSource;
  private subtitle?: Phaser.GameObjects.Text;
  private prompt?: Phaser.GameObjects.Text;
  private speech?: SpeechBubble;
  private unsubscribeLocale?: Unsubscribe;
  private drift = 0;
  private starting = false;

  constructor(dependencies: SceneServices) {
    super({ key: TITLE_SCENE_KEY });
    this.dependencies = dependencies;
  }

  create(): void {
    this.starting = false;
    this.backdrop = new ForestBackdrop(this);
    this.addGround();
    addFireflies(this, MAX_VIEW_WIDTH, LOGICAL_HEIGHT, 0xd8ff9a).setX(GROUND_LEFT);
    addViewVignette(this, forestKey('vignette'));
    onViewResize(this, () => {
      this.cameras.main.setScroll(
        LOGICAL_WIDTH / 2 - this.scale.width / 2,
        LOGICAL_HEIGHT / 2 - this.scale.height / 2,
      );
    });
    this.addTitle();
    this.speech = new SpeechBubble(this, SPEECH_TIP.x, SPEECH_TIP.y, LOGICAL_WIDTH / 2);
    this.inputSource = this.dependencies.input;
    this.inputSource.poll();
    this.input.on(Phaser.Input.Events.POINTER_DOWN, () => {
      this.begin();
    });
    this.applyLocale(this.dependencies.initialLocale);
    this.unsubscribeLocale = this.dependencies.bridge.toGame.on('localeChanged', ({ locale }) => {
      this.applyLocale(locale);
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.unsubscribeLocale?.();
    });
    this.cameras.main.fadeIn(500, 0, 0, 0);
    this.dependencies.audio.playMusic('title');
    this.dependencies.bridge.toUi.emit('screenChanged', { screen: 'title' });
    this.dependencies.bridge.toUi.emit('sceneReady', { sceneKey: TITLE_SCENE_KEY });
  }

  override update(time: number, deltaMs: number): void {
    this.drift += (DRIFT_SPEED * deltaMs) / 1000;
    this.backdrop.scrollTo(this.drift, time);
    const actions = this.inputSource.poll();
    if (anyPressed(actions)) this.dependencies.audio.unlock();
    if (startPressed(actions)) this.begin();
  }

  private begin(): void {
    if (this.starting) return;
    this.starting = true;
    const audio = this.dependencies.audio;
    audio.unlock();
    audio.stopMusic();
    audio.play('start');
    const levelId = this.dependencies.levels.levelIds[0];
    if (levelId === undefined) throw new Error('No levels are bundled');
    const level = this.dependencies.levels.load(levelId);
    if (!level.ok) throw new Error(level.error);
    const data: LevelSceneData = {
      levelId,
      run: createRunState(STARTING_LIVES, level.value.timeLimitSeconds),
    };
    this.cameras.main.fadeOut(450, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.start(LEVEL_SCENE_KEY, data);
    });
  }

  private addGround(): void {
    const columns = Math.ceil(MAX_VIEW_WIDTH / 64);
    const top = Array.from({ length: columns }, (_, column) =>
      column === 0 ? 0 : column === columns - 1 ? 2 : 1,
    );
    const bottom = top.map((tile) => tile + 4);
    const map = this.make.tilemap({ data: [top, bottom], tileWidth: 64, tileHeight: 64 });
    const tileset = map.addTilesetImage(TERRAIN_KEY, TERRAIN_KEY, 64, 64, 0, 0);
    if (tileset !== null) map.createLayer(0, tileset, GROUND_LEFT, GROUND_TOP);
    const bushes: readonly [string, number, number, boolean][] = [
      ['bushTall', 150, 1.15, false],
      ['bushWide', 1130, 1.1, true],
    ];
    for (const [bush, x, scale, flip] of bushes) {
      this.add
        .image(x, GROUND_TOP + 30, forestKey(bush))
        .setOrigin(0.5, 1)
        .setScale(scale)
        .setFlipX(flip)
        .setDepth(-1);
    }
    const plants: readonly [string, number, number][] = [
      ['tuftFern', 70, 0.8],
      ['tuftGrass', 330, 0.7],
      ['tuftBloom', 440, 0.65],
      ['tuftGrass', 860, 0.75],
      ['tuftFern', 1000, 0.7],
      ['tuftBloom', 1210, 0.7],
    ];
    for (const [plant, x, scale] of plants) {
      const image = this.add
        .image(x, GROUND_TOP + 22, forestKey(plant))
        .setOrigin(0.5, 1)
        .setScale(scale)
        .setAngle(-2);
      this.tweens.add({
        targets: image,
        angle: 2,
        duration: 2200 + x,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }
    this.add
      .image(640, GROUND_TOP - 60, forestKey('glow'))
      .setScale(4)
      .setTint(0x9fd8ff)
      .setAlpha(0.35)
      .setBlendMode(Phaser.BlendModes.ADD);
    new HeroAvatar(this, 640, GROUND_TOP + 18).sprite.setScale(HeroAvatar.scaleFor(1.15));
  }

  private addTitle(): void {
    const title = this.add
      .text(LOGICAL_WIDTH / 2, 168, GAME_TITLE, {
        fontFamily: TITLE_FONT,
        fontSize: '92px',
        fontStyle: 'bold',
        color: '#EFFFD6',
        stroke: '#06130E',
        strokeThickness: 14,
        shadow: { offsetX: 0, offsetY: 8, color: '#000000', blur: 18, fill: true, stroke: true },
      })
      .setOrigin(0.5);
    this.tweens.add({
      targets: title,
      y: 160,
      duration: 2400,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    this.subtitle = this.add
      .text(LOGICAL_WIDTH / 2, 256, '', {
        fontFamily: TITLE_FONT,
        fontSize: '34px',
        color: '#B4F070',
        stroke: '#06130E',
        strokeThickness: 8,
      })
      .setOrigin(0.5);
    this.prompt = this.add
      .text(LOGICAL_WIDTH / 2, 372, '', {
        fontFamily: TITLE_FONT,
        fontSize: '30px',
        fontStyle: 'bold',
        color: '#FFE7A3',
        stroke: '#06130E',
        strokeThickness: 8,
      })
      .setOrigin(0.5);
    this.tweens.add({
      targets: this.prompt,
      alpha: 0.35,
      duration: 700,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  private applyLocale(locale: LocaleCode): void {
    const translator = this.dependencies.createTranslator(locale);
    this.subtitle?.setText(translator.translate('title.subtitle'));
    this.prompt?.setText(translator.translate('title.prompt'));
    this.speech?.say(translator.translate('title.speech'));
  }
}
