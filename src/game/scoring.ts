export interface ScoreState {
  score: number;
  coins: number;
  combo: number;
  bestCombo: number;
  multiplier: number;
  lettersCorrect: number;
  lettersWrong: number;
  wordsCompleted: number;
  perfectWords: number;
  gatesPassed: number;
  closeCalls: number;
}

export function createScoreState(): ScoreState {
  return {
    score: 0,
    coins: 0,
    combo: 0,
    bestCombo: 0,
    multiplier: 1,
    lettersCorrect: 0,
    lettersWrong: 0,
    wordsCompleted: 0,
    perfectWords: 0,
    gatesPassed: 0,
    closeCalls: 0,
  };
}

export function multiplierForCombo(combo: number): number {
  if (combo >= 16) return 8;
  if (combo >= 10) return 4;
  if (combo >= 5) return 2;
  return 1;
}

export function applyCorrectLetter(state: ScoreState, doubleCoins: boolean): ScoreState {
  const combo = state.combo + 1;
  const multiplier = multiplierForCombo(combo);
  const gained = 10 * multiplier;
  const coins = (doubleCoins ? 2 : 1) + (combo % 5 === 0 ? 1 : 0);
  return {
    ...state,
    combo,
    bestCombo: Math.max(state.bestCombo, combo),
    multiplier,
    score: state.score + gained,
    coins: state.coins + coins,
    lettersCorrect: state.lettersCorrect + 1,
  };
}

export function applyWrongLetter(state: ScoreState): ScoreState {
  return {
    ...state,
    combo: 0,
    multiplier: 1,
    lettersWrong: state.lettersWrong + 1,
    score: Math.max(0, state.score - 5),
  };
}

export function applyGatePass(state: ScoreState, closeCall: boolean): ScoreState {
  const bonus = closeCall ? 15 * state.multiplier : 2;
  return {
    ...state,
    gatesPassed: state.gatesPassed + 1,
    closeCalls: state.closeCalls + (closeCall ? 1 : 0),
    score: state.score + bonus,
  };
}

export function applyWordComplete(
  state: ScoreState,
  perfect: boolean,
  doubleCoins: boolean,
): ScoreState {
  const bonus = perfect ? 50 * state.multiplier : 20;
  const coins = (perfect ? 8 : 4) * (doubleCoins ? 2 : 1);
  return {
    ...state,
    wordsCompleted: state.wordsCompleted + 1,
    perfectWords: state.perfectWords + (perfect ? 1 : 0),
    score: state.score + bonus,
    coins: state.coins + coins,
  };
}

export function accuracy(state: ScoreState): number {
  const total = state.lettersCorrect + state.lettersWrong;
  if (total === 0) return 1;
  return state.lettersCorrect / total;
}
