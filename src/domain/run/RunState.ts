export type PowerLevel = 'base' | 'grown' | 'spark';

export const isBig = (power: PowerLevel): boolean => power !== 'base';

export const canCastSpark = (power: PowerLevel): boolean => power === 'spark';

export interface RunRules {
  readonly gemPoints: number;
  readonly gemsPerExtraLife: number;
  readonly stompBasePoints: number;
  readonly stompChainCap: number;
  readonly powerUpPoints: number;
  readonly relicPoints: number;
  readonly timeBonusPerSecond: number;
  readonly maxLives: number;
}

export const RUN_RULES: RunRules = {
  gemPoints: 100,
  gemsPerExtraLife: 100,
  stompBasePoints: 200,
  stompChainCap: 3200,
  powerUpPoints: 1000,
  relicPoints: 2000,
  timeBonusPerSecond: 50,
  maxLives: 99,
};

export interface RunState {
  readonly score: number;
  readonly gems: number;
  readonly lives: number;
  readonly power: PowerLevel;
  readonly stompChain: number;
  readonly secondsLeft: number;
}

export const createRunState = (lives: number, secondsLeft: number): RunState => ({
  score: 0,
  gems: 0,
  lives,
  power: 'base',
  stompChain: 0,
  secondsLeft,
});

const withExtraLives = (rules: RunRules, state: RunState, extraLives: number): RunState => ({
  ...state,
  lives: Math.min(rules.maxLives, state.lives + extraLives),
});

export const collectGem = (rules: RunRules, state: RunState): RunState => {
  const gems = state.gems + 1;
  const earnedLife = gems % rules.gemsPerExtraLife === 0 ? 1 : 0;
  return withExtraLives(
    rules,
    { ...state, gems, score: state.score + rules.gemPoints },
    earnedLife,
  );
};

export const stompPoints = (rules: RunRules, chain: number): number =>
  Math.min(rules.stompChainCap, rules.stompBasePoints * 2 ** chain);

export const registerStomp = (rules: RunRules, state: RunState): RunState => ({
  ...state,
  score: state.score + stompPoints(rules, state.stompChain),
  stompChain: state.stompChain + 1,
});

export const resetStompChain = (state: RunState): RunState =>
  state.stompChain === 0 ? state : { ...state, stompChain: 0 };

export const collectPowerUp = (rules: RunRules, state: RunState): RunState =>
  isBig(state.power)
    ? { ...state, score: state.score + rules.powerUpPoints }
    : { ...state, power: 'grown', score: state.score + rules.powerUpPoints };

export const collectSparkOrb = (rules: RunRules, state: RunState): RunState => ({
  ...state,
  power: 'spark',
  score: state.score + rules.powerUpPoints,
});

export const collectRelic = (rules: RunRules, state: RunState): RunState => ({
  ...state,
  score: state.score + rules.relicPoints,
});

export const addPoints = (state: RunState, points: number): RunState => ({
  ...state,
  score: state.score + points,
});

export type DamageOutcome = 'shrunk' | 'defeated';

export const takeDamage = (
  state: RunState,
): { readonly state: RunState; readonly outcome: DamageOutcome } =>
  isBig(state.power)
    ? { state: { ...state, power: 'base' }, outcome: 'shrunk' }
    : { state, outcome: 'defeated' };

export const loseLife = (state: RunState, secondsLeft: number): RunState => ({
  ...state,
  lives: Math.max(0, state.lives - 1),
  power: 'base',
  stompChain: 0,
  secondsLeft,
});

export const isGameOver = (state: RunState): boolean => state.lives === 0;

export const tickClock = (state: RunState, deltaSeconds: number): RunState => ({
  ...state,
  secondsLeft: Math.max(0, state.secondsLeft - deltaSeconds),
});

export const completeLevel = (rules: RunRules, state: RunState): RunState => ({
  ...state,
  score: state.score + Math.floor(state.secondsLeft) * rules.timeBonusPerSecond,
  secondsLeft: 0,
});
