import type { AudioPlayer } from '../../src/application/ports/AudioPlayer.ts';
import { idleSnapshot } from '../../src/domain/input/GameAction.ts';
import { failure } from '../../src/domain/shared/Result.ts';
import type { GameServices } from '../../src/presentation/react/App.tsx';

const silentAudio: AudioPlayer = {
  unlock: () => undefined,
  play: () => undefined,
  playMusic: () => undefined,
  stopMusic: () => undefined,
  setMuted: () => undefined,
  dispose: () => undefined,
};

export const createFakeServices = (): GameServices => ({
  levels: { levelIds: [], load: (levelId) => failure(`no level ${levelId}`) },
  audio: silentAudio,
  createInput: () => ({ poll: idleSnapshot, dispose: () => undefined }),
});
