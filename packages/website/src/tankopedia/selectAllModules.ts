import type { TankDefinition } from "@blitzkit/protos";
import type { TankState } from "./tankState";

export enum ModuleExtreme {
  Stock,
  Top,
}

type ModuleState = Pick<
  TankState,
  "turret" | "gun" | "shell" | "engine" | "track"
>;

export function selectAllModules(
  draft: ModuleState,
  tank: TankDefinition,
  extreme: ModuleExtreme,
) {
  const pick = <Item>(list: Item[]) =>
    extreme === ModuleExtreme.Stock ? list[0] : list.at(-1)!;
  const turret = pick(tank.turrets);
  const gun = pick(turret.guns);

  draft.turret = turret.id;
  draft.gun = gun.id;
  draft.shell = gun.shells[0].id;
  draft.engine = pick(tank.engines).id;
  draft.track = pick(tank.tracks).id;
}
