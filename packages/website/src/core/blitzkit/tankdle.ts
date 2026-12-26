import type { TankDefinition } from "@blitzkit/protos";
import { api } from "../../api/dynamic";
import {
  TANKDLE_CLUES,
  TANKDLE_DAY_MS,
  TANKDLE_FIRST_DAY,
  TANKDLE_NUMERIC_CLUES,
} from "../../config/tankdle";
import { tankHeight } from "../../tankopedia/tankHeight";
import { TankdleClue, TankdleClueResult } from "./tankdleClue";

const tankDefinitions = await api.tanks();
const modelDefinitions = await api.models();

const ids = Object.keys(tankDefinitions.tanks)
  .map(Number)
  .sort((a, b) => a - b);

// seeded, so every player gets the same shuffle
function mulberry32(seed: number) {
  let state = seed;

  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// days since the epoch, in UTC, so the whole world switches at the same time
export function tankdleDay() {
  return Math.floor(Date.now() / TANKDLE_DAY_MS);
}

// each cycle of days through the roster is its own shuffle, so a tank never
// repeats before every other has had its turn
export function dailyTankdleTank(day: number) {
  const cycle = Math.floor(day / ids.length);
  const random = mulberry32(cycle);
  const shuffled = [...ids];

  for (let index = shuffled.length - 1; index > 0; index--) {
    const swap = Math.floor(random() * (index + 1));

    [shuffled[index], shuffled[swap]] = [shuffled[swap], shuffled[index]];
  }

  return shuffled[day % shuffled.length];
}

export function tankdleClues(tank: TankDefinition) {
  const turret = tank.turrets.at(-1)!;
  const gun = turret.guns.at(-1)!;

  return {
    [TankdleClue.Tier]: tank.tier,
    [TankdleClue.Class]: tank.class,
    [TankdleClue.Nation]: tank.nation,
    [TankdleClue.Damage]: gun.shells[0].armor_damage,
    [TankdleClue.Health]: tank.hull!.health + turret.health,
    // rounded to what's shown, so equal heights count as a match
    [TankdleClue.Height]: Number(
      tankHeight(modelDefinitions.models[tank.id], turret.id).toFixed(1),
    ),
  };
}

export type TankdleClues = ReturnType<typeof tankdleClues>;

export function compareTankdleClue(
  clue: TankdleClue,
  guess: TankdleClues,
  target: TankdleClues,
) {
  if (guess[clue] === target[clue]) return TankdleClueResult.Correct;
  if (!TANKDLE_NUMERIC_CLUES.has(clue)) return TankdleClueResult.Incorrect;

  return (target[clue] as number) > (guess[clue] as number)
    ? TankdleClueResult.Higher
    : TankdleClueResult.Lower;
}

// the result of every clue, a row per guess
export function tankdleMatrix(guesses: number[], tank: number) {
  const targetClues = tankdleClues(tankDefinitions.tanks[tank]);

  return guesses.map((guess) => {
    const guessClues = tankdleClues(tankDefinitions.tanks[guess]);

    return TANKDLE_CLUES.map((clue) =>
      compareTankdleClue(clue, guessClues, targetClues),
    );
  });
}

export function tankdleNumber(day: number) {
  return day - TANKDLE_FIRST_DAY + 1;
}
