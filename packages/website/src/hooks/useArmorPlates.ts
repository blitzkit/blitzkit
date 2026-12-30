import type { Armor } from "@blitzkit/protos";
import { useMemo } from "react";
import type { Object3D } from "three";
import { nameToArmorId } from "../core/blitzkit/nameToArmorId";
import { resolveArmor } from "../core/blitzkit/resolveThickness";
import { Tankopedia } from "../stores/tankopedia";
import { DuelSide } from "../types/duelSide";
import { useArmor } from "./useArmor";
import { useDuelModels } from "./useDuelModels";

export interface ArmorPlate {
  node: Object3D;
  thickness: number;
}

export interface SectionPlates {
  primary: ArmorPlate[];
  spaced: ArmorPlate[];
}

// the protagonist's hull, turret and gun plates; nodes whose name contains
// hiddenState are dynamic armor in the other state
export function useArmorPlates(hiddenState: string) {
  const tank = Tankopedia.use(
    (state) => state.members[DuelSide.Protagonist].tank,
  );
  const models = useDuelModels(DuelSide.Protagonist);
  const { gltf } = useArmor(tank);

  const armorPlates = useMemo(() => {
    const nodes = Object.values(gltf.nodes);

    function platesOf(prefix: string, armor: Armor) {
      const plates: SectionPlates = { primary: [], spaced: [] };

      for (const node of nodes) {
        if (!node.name.startsWith(prefix) || node.name.includes(hiddenState)) {
          continue;
        }

        const { spaced, thickness } = resolveArmor(
          armor,
          nameToArmorId(node.name),
        );

        plates[spaced ? "spaced" : "primary"].push({ node, thickness });
      }

      return plates;
    }

    const hullPlates = platesOf("hull_", models.tank.armor!);
    const turretPlates = platesOf(
      `turret_${models.turret.model_id.toString().padStart(2, "0")}`,
      models.turret.armor!,
    );
    const gunPlates = platesOf(
      `gun_${models.gun.model_id.toString().padStart(2, "0")}`,
      models.gun.armor!,
    );

    return { hull: hullPlates, turret: turretPlates, gun: gunPlates };
  }, [gltf, models.tank, models.turret, models.gun, hiddenState]);

  return armorPlates;
}
