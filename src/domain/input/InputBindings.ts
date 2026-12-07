import { GAME_ACTIONS, type GameAction } from './GameAction.ts';

export type KeyBindings = Readonly<Record<GameAction, readonly string[]>>;

export type GamepadButtonBindings = Readonly<Record<GameAction, readonly number[]>>;

export const DEFAULT_KEY_BINDINGS: KeyBindings = {
  moveLeft: ['ArrowLeft'],
  moveRight: ['ArrowRight'],
  up: [],
  down: ['ArrowDown'],
  jump: ['ArrowUp'],
  run: ['ShiftLeft', 'ShiftRight'],
  attack: ['KeyZ'],
  pause: ['Space', 'Escape', 'KeyP'],
};

export const DEFAULT_GAMEPAD_BINDINGS: GamepadButtonBindings = {
  moveLeft: [14],
  moveRight: [15],
  up: [12],
  down: [13],
  jump: [0],
  run: [2],
  attack: [1],
  pause: [9],
};

export const rebindKey = (
  bindings: KeyBindings,
  action: GameAction,
  keys: readonly string[],
): KeyBindings => {
  const rebound: Record<GameAction, readonly string[]> = { ...bindings };
  for (const existing of GAME_ACTIONS) {
    rebound[existing] =
      existing === action ? [...keys] : bindings[existing].filter((code) => !keys.includes(code));
  }
  return rebound;
};
