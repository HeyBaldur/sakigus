import Phaser from 'phaser';
import type { GameFactory, SceneServices } from './GameHandle.ts';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from './displayConfig.ts';
import { BootScene } from './scenes/BootScene.ts';
import { LEVEL_SCENE_KEY, LevelScene } from './scenes/level/LevelScene.ts';
import { TitleScene } from './scenes/TitleScene.ts';
import { uiColor } from '../art/palettes.ts';

export const createGame: GameFactory = (parent, dependencies) => {
  const services: SceneServices = { ...dependencies, input: dependencies.createInput() };
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    backgroundColor: uiColor('ink'),
    scale: {
      mode: Phaser.Scale.EXPAND,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: LOGICAL_WIDTH,
      height: LOGICAL_HEIGHT,
    },
    fps: { target: 60, min: 30 },
    physics: {
      default: 'arcade',
      arcade: { gravity: { x: 0, y: 0 }, tileBias: 56, overlapBias: 12, fixedStep: false },
    },
    audio: { noAudio: true },
    input: { keyboard: false, gamepad: false },
    banner: false,
    scene: [new BootScene(), new TitleScene(services), new LevelScene(services)],
  });
  const { toGame } = dependencies.bridge;
  const unsubscribers = [
    toGame.on('pauseGame', () => {
      if (game.scene.isActive(LEVEL_SCENE_KEY)) game.scene.pause(LEVEL_SCENE_KEY);
    }),
    toGame.on('resumeGame', () => {
      if (game.scene.isPaused(LEVEL_SCENE_KEY)) game.scene.resume(LEVEL_SCENE_KEY);
    }),
  ];
  return {
    destroy: () => {
      for (const unsubscribe of unsubscribers) unsubscribe();
      dependencies.audio.stopMusic();
      services.input.dispose();
      game.destroy(true);
    },
  };
};
