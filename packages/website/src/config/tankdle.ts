import { TankdleClue } from "../core/blitzkit/tankdleClue";

export const TANKDLE_MAX_GUESSES = 9;

export const TANKDLE_DAY_MS = 86_400_000;

// the first Tankdle, in days since the epoch (UTC)
export const TANKDLE_FIRST_DAY = Date.UTC(2026, 11, 27) / TANKDLE_DAY_MS;

// how long the last row's reveal gets before the result replaces the board
export const TANKDLE_RESULT_DELAY = 1800;

// columns left to right
export const TANKDLE_CLUES = [
  TankdleClue.Tier,
  TankdleClue.Class,
  TankdleClue.Nation,
  TankdleClue.Damage,
  TankdleClue.Health,
  TankdleClue.Height,
];

// clues that hint higher or lower instead of just wrong
export const TANKDLE_NUMERIC_CLUES = new Set([
  TankdleClue.Tier,
  TankdleClue.Damage,
  TankdleClue.Health,
  TankdleClue.Height,
]);
