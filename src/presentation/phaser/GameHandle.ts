import type { AudioPlayer } from '../../application/ports/AudioPlayer.ts';
import type { InputSource } from '../../application/ports/InputSource.ts';
import type { LevelRepository } from '../../application/ports/LevelRepository.ts';
import type { Translator } from '../../application/ports/Translator.ts';
import type { TranslationKey } from '../../infrastructure/i18n/dictionaries.ts';
import type { GameBridge } from '../bridge/GameBridge.ts';

export interface GameHandle {
  destroy(): void;
}

export interface HeroProbe {
  readonly x: number;
  readonly y: number;
  readonly grounded: boolean;
  readonly state: 'playing' | 'dying' | 'clearing';
  readonly power: string;
  readonly score: number;
  readonly cameraX: number;
  readonly frame: string;
  readonly bolts: readonly { readonly x: number; readonly y: number }[];
  readonly enemies: readonly { readonly x: number; readonly y: number }[];
}

export interface GameDependencies {
  readonly bridge: GameBridge;
  readonly createTranslator: (locale: Translator['locale']) => Translator<TranslationKey>;
  readonly initialLocale: Translator['locale'];
  readonly levels: LevelRepository;
  readonly audio: AudioPlayer;
  readonly createInput: () => InputSource;
  readonly reportHero?: (probe: HeroProbe) => void;
}

export interface SceneServices extends GameDependencies {
  readonly input: InputSource;
}

export type GameFactory = (parent: HTMLElement, dependencies: GameDependencies) => GameHandle;
