import { TankleClue } from "../core/blitzkit/tankleClue";

export const TANKLE_MAX_GUESSES = 9;

// columns left to right
export const TANKLE_CLUES = [
  TankleClue.Tier,
  TankleClue.Class,
  TankleClue.Nation,
  TankleClue.Type,
  TankleClue.GunType,
  TankleClue.Health,
  TankleClue.Damage,
  TankleClue.Reload,
];

// clues that hint higher or lower instead of just wrong
export const TANKLE_NUMERIC_CLUES = new Set([
  TankleClue.Tier,
  TankleClue.Health,
  TankleClue.Damage,
  TankleClue.Reload,
]);
