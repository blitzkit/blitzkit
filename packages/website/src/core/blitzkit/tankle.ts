import type { TankDefinition } from "@blitzkit/protos";
import { api } from "../../api/dynamic";
import { TANKLE_NUMERIC_CLUES } from "../../config/tankle";
import { TankleClue, TankleClueResult } from "./tankleClue";

const tankDefinitions = await api.tanks();

const ids = Object.keys(tankDefinitions.tanks);

export function randomTankleTank() {
  return Number(ids[Math.floor(Math.random() * ids.length)]);
}

export function tankleClues(tank: TankDefinition) {
  const turret = tank.turrets.at(-1)!;
  const gun = turret.guns.at(-1)!;
  const gunType = gun.gun_type!;
  const reload =
    gunType.$case === "regular"
      ? gunType.value.reload
      : gunType.value.intra_clip;

  return {
    [TankleClue.Tier]: tank.tier,
    [TankleClue.Class]: tank.class,
    [TankleClue.Nation]: tank.nation,
    [TankleClue.Type]: tank.type,
    [TankleClue.GunType]: gunType.$case,
    [TankleClue.Health]: tank.health + turret.health,
    [TankleClue.Damage]: gun.shells[0].armor_damage,
    [TankleClue.Reload]: Number(reload.toFixed(1)),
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
