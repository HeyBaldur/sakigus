import Phaser from 'phaser';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH, MAX_VIEW_WIDTH } from '../../displayConfig.ts';
import { BACKDROP_LAYERS, forestKey } from './forestArt.ts';

interface BackdropLayer {
  readonly sprite: Phaser.GameObjects.TileSprite;
  readonly top: number;
  readonly scroll: number;
  readonly drift: number;
  readonly pulse: boolean;
}

const FOG_BANDS = [{ after: 'farForest', y: 330, scroll: 0.2, drift: 9, alpha: 0.3 }] as const;

export class ForestBackdrop {
  private readonly layers: BackdropLayer[] = [];

  constructor(scene: Phaser.Scene) {
    for (const definition of BACKDROP_LAYERS) {
      const sprite = scene.add
        .tileSprite(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT, forestKey(definition.name))
        .setOrigin(0)
        .setScrollFactor(0);
      if (definition.additive) sprite.setBlendMode(Phaser.BlendModes.ADD);
      this.layers.push({
        sprite,
        top: 0,
        scroll: definition.scroll,
        drift: 0,
        pulse: definition.additive,
      });
      for (const fog of FOG_BANDS.filter((band) => band.after === definition.name)) {
        const band = scene.add
          .tileSprite(0, fog.y, LOGICAL_WIDTH, 360, forestKey('fog'))
          .setOrigin(0)
          .setScrollFactor(0)
          .setAlpha(fog.alpha);
        this.layers.push({
          sprite: band,
          top: fog.y,
          scroll: fog.scroll,
          drift: fog.drift,
          pulse: false,
        });
      }
    }
    addFallingLeaves(scene);
    onViewResize(scene, (frame) => {
      for (const layer of this.layers) {
        layer.sprite.setPosition(frame.x, frame.y + layer.top);
        layer.sprite.setSize(frame.width, layer.sprite.height);
      }
    });
  }

  scrollTo(cameraX: number, time: number): void {
    const seconds = time / 1000;
    for (const layer of this.layers) {
      layer.sprite.tilePositionX = cameraX * layer.scroll + seconds * layer.drift;
      if (layer.pulse) layer.sprite.setAlpha(0.7 + Math.sin(seconds * 0.7) * 0.3);
    }
  }
}

const addFallingLeaves = (scene: Phaser.Scene): void => {
  scene.add
    .particles(0, 0, forestKey('leaf'), {
      x: { min: -100, max: MAX_VIEW_WIDTH + 200 },
      y: -20,
      lifespan: 9000,
      speedX: { min: -70, max: -20 },
      speedY: { min: 40, max: 80 },
      rotate: { start: 0, end: 720 },
      scale: { min: 0.6, max: 1.2 },
      alpha: { start: 0.9, end: 0.4 },
      frequency: 420,
      maxAliveParticles: 30,
    })
    .setScrollFactor(0.4, 0)
    .setDepth(55);
};

export interface ViewFrame {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly zoom: number;
}

export const viewFrame = (scene: Phaser.Scene): ViewFrame => {
  const { width, height } = scene.scale;
  const zoom = Math.max(1, height / LOGICAL_HEIGHT);
  return {
    x: (width / 2) * (1 - 1 / zoom),
    y: (height / 2) * (1 - 1 / zoom),
    width: width / zoom,
    zoom,
  };
};

export const onViewResize = (scene: Phaser.Scene, apply: (frame: ViewFrame) => void): void => {
  const listener = (): void => {
    const frame = viewFrame(scene);
    scene.cameras.main.setZoom(frame.zoom);
    apply(frame);
  };
  listener();
  scene.scale.on(Phaser.Scale.Events.RESIZE, listener);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    scene.scale.off(Phaser.Scale.Events.RESIZE, listener);
  });
};

export const addViewVignette = (scene: Phaser.Scene, key: string): Phaser.GameObjects.Image => {
  const vignette = scene.add.image(0, 0, key).setOrigin(0).setScrollFactor(0);
  onViewResize(scene, (frame) => {
    vignette.setPosition(frame.x, frame.y).setDisplaySize(frame.width, LOGICAL_HEIGHT);
  });
  return vignette;
};

export const addFireflies = (
  scene: Phaser.Scene,
  width: number,
  height: number,
  color: number,
): Phaser.GameObjects.Particles.ParticleEmitter =>
  scene.add.particles(0, 0, forestKey('glow'), {
    x: { min: 0, max: width },
    y: { min: height * 0.15, max: height * 0.95 },
    lifespan: { min: 4000, max: 7000 },
    speedX: { min: -24, max: 24 },
    speedY: { min: -30, max: 10 },
    scale: { start: 0.08, end: 0.26, ease: 'Sine.easeInOut' },
    alpha: { values: [0, 0.95, 0.5, 1, 0], interpolation: 'catmull' },
    tint: color,
    blendMode: Phaser.BlendModes.ADD,
    frequency: Math.max(12, Math.round(140 * (LOGICAL_WIDTH / width))),
    maxAliveParticles: Math.round(90 * (width / LOGICAL_WIDTH)),
  });
