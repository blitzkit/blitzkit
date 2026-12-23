import { isTankCompatible } from "@blitzkit/core";
import type { TankDefinition } from "@blitzkit/protos";
import { times } from "lodash-es";
import { api } from "../../api/dynamic";
import type { TankFilters } from "../../stores/tankFilters";

const SHELLS = times(3, (index) => index);

const consumableDefinitions = await api.consumables();
const provisionDefinitions = await api.provisions();
const gameDefinitions = await api.game();

export async function filterTank(
  filters: TankFilters,
  tank: TankDefinition,
  owned: number[] = [],
) {
  return (
    ((!filters.showOwned && !filters.showUnowned) ||
      (filters.showOwned && owned.includes(tank.id)) ||
      (filters.showUnowned && !owned.includes(tank.id))) &&
    (filters.tiers.length === 0 || filters.tiers.includes(tank.tier)) &&
    (filters.nations.length === 0 || filters.nations.includes(tank.nation)) &&
    (filters.classes.length === 0 || filters.classes.includes(tank.class)) &&
    (filters.gameplayRoles.length === 0 ||
      (tank.gameplay_role !== undefined &&
        filters.gameplayRoles.includes(tank.gameplay_role))) &&
    (filters.types.length === 0 || filters.types.includes(tank.type)) &&
    ((!filters.showTesting && !filters.showNonTesting) ||
      (filters.showTesting && tank.testing) ||
      (filters.showNonTesting && !tank.testing)) &&
    (filters.gunType.length === 0 ||
      (filters.gunType.includes("regular") &&
        tank.turrets.some((turret) =>
          turret.guns.some((gun) => gun.gun_type!.$case === "regular"),
        )) ||
      (filters.gunType.includes("auto_loader") &&
        tank.turrets.some((turret) =>
          turret.guns.some((gun) => gun.gun_type!.$case === "auto_loader"),
        )) ||
      (filters.gunType.includes("auto_reloader") &&
        tank.turrets.some((turret) =>
          turret.guns.some((gun) => gun.gun_type!.$case === "auto_reloader"),
        ))) &&
    tank.turrets.some((turret) =>
      turret.guns.some((gun) =>
        SHELLS.every(
          (index) =>
            filters.shells[index] === null ||
            gun.shells[index] === undefined ||
            gun.shells[index].type === filters.shells[index],
        ),
      ),
    ) &&
    (filters.consumables.length === 0 ||
      filters.consumables.every((consumable) =>
        tank.turrets.some((turret) =>
          turret.guns.some((gun) =>
            isTankCompatible(
              tank,
              gun,
              consumableDefinitions.consumables[consumable].include,
              consumableDefinitions.consumables[consumable].exclude,
            ),
          ),
        ),
      )) &&
    (filters.provisions.length === 0 ||
      filters.provisions.every((provision) =>
        tank.turrets.some((turret) =>
          turret.guns.some((gun) =>
            isTankCompatible(
              tank,
              gun,
              provisionDefinitions.provisions[provision].include,
              provisionDefinitions.provisions[provision].exclude,
            ),
          ),
        ),
      )) &&
    (filters.abilities.length === 0 ||
      Object.values(tank.roles).some((id) =>
        gameDefinitions.roles[id as unknown as number].consumables.some(
          (consumable) => filters.abilities.includes(consumable),
        ),
      )) &&
    (filters.powers.length === 0 ||
      Object.values(tank.roles).some((id) =>
        gameDefinitions.roles[id as unknown as number].provisions.some(
          (consumable) => filters.powers.includes(consumable),
        ),
      ))
  );
}
