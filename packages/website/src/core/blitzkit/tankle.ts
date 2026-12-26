import type { TankDefinition } from "@blitzkit/protos";
import { api } from "../../api/dynamic";
import { TANKLE_NUMERIC_CLUES } from "../../config/tankle";
import { tankHeight } from "../../tankopedia/tankHeight";
import { TankleClue, TankleClueResult } from "./tankleClue";

const tankDefinitions = await api.tanks();
const modelDefinitions = await api.models();

const ids = Object.keys(tankDefinitions.tanks);

export function randomTankleTank() {
  return Number(ids[Math.floor(Math.random() * ids.length)]);
}

export function tankleClues(tank: TankDefinition) {
  const turret = tank.turrets.at(-1)!;
  const gun = turret.guns.at(-1)!;

  return {
    [TankleClue.Tier]: tank.tier,
    [TankleClue.Class]: tank.class,
    [TankleClue.Nation]: tank.nation,
    [TankleClue.Damage]: gun.shells[0].armor_damage,
    [TankleClue.Health]: tank.hull!.health + turret.health,
    // rounded to what's shown, so equal heights count as a match
    [TankleClue.Height]: Number(
      tankHeight(modelDefinitions.models[tank.id], turret.id).toFixed(1),
    ),
  };
}

export type TankleClues = ReturnType<typeof tankleClues>;

export function compareTankleClue(
  clue: TankleClue,
  guess: TankleClues,
  target: TankleClues,
) {
  if (guess[clue] === target[clue]) return TankleClueResult.Correct;
  if (!TANKLE_NUMERIC_CLUES.has(clue)) return TankleClueResult.Incorrect;

  return (target[clue] as number) > (guess[clue] as number)
    ? TankleClueResult.Higher
    : TankleClueResult.Lower;
}
