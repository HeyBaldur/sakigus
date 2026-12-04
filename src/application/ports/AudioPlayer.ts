export const SOUND_CUES = [
  'jump',
  'gem',
  'stomp',
  'bump',
  'breakBlock',
  'powerAppear',
  'powerUp',
  'hurt',
  'defeat',
  'checkpoint',
  'relic',
  'levelClear',
  'gameOver',
  'pause',
  'start',
  'cast',
] as const;

export type SoundCue = (typeof SOUND_CUES)[number];

export type MusicTrack = 'title' | 'forest';

export interface AudioPlayer {
  unlock(): void;
  play(cue: SoundCue): void;
  playMusic(track: MusicTrack): void;
  stopMusic(): void;
  setMuted(muted: boolean): void;
  dispose(): void;
}
