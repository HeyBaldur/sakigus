import { DEFAULT_LOCALE, type LocaleCode } from './LocaleCode.ts';

export interface GameSettings {
  readonly locale: LocaleCode;
  readonly musicVolume: number;
  readonly effectsVolume: number;
  readonly reduceScreenShake: boolean;
  readonly reduceFlashes: boolean;
}

export const DEFAULT_SETTINGS: GameSettings = {
  locale: DEFAULT_LOCALE,
  musicVolume: 0.8,
  effectsVolume: 0.8,
  reduceScreenShake: false,
  reduceFlashes: false,
};
