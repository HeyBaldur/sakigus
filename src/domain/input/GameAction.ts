export const GAME_ACTIONS = [
  'moveLeft',
  'moveRight',
  'up',
  'down',
  'jump',
  'run',
  'attack',
  'pause',
] as const;

export type GameAction = (typeof GAME_ACTIONS)[number];

export interface ActionState {
  readonly held: boolean;
  readonly pressed: boolean;
  readonly released: boolean;
}

export type ActionSnapshot = Readonly<Record<GameAction, ActionState>>;

const IDLE_ACTION: ActionState = { held: false, pressed: false, released: false };

export const idleSnapshot = (): ActionSnapshot =>
  Object.fromEntries(GAME_ACTIONS.map((action) => [action, IDLE_ACTION])) as ActionSnapshot;
