import { TankleClue } from "../core/blitzkit/tankleClue";

export const TANKLE_MAX_GUESSES = 9;

// columns left to right
export const TANKLE_CLUES = [
  TankleClue.Tier,
  TankleClue.Class,
  TankleClue.Nation,
  TankleClue.Damage,
  TankleClue.Health,
  TankleClue.Height,
];

// clues that hint higher or lower instead of just wrong
export const TANKLE_NUMERIC_CLUES = new Set([
  TankleClue.Tier,
  TankleClue.Damage,
  TankleClue.Health,
  TankleClue.Height,
]);
