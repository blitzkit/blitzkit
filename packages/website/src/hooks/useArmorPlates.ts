import type { Armor } from "@blitzkit/protos";
import { useMemo } from "react";
import type { Object3D } from "three";
import { nameToArmorId } from "../core/blitzkit/nameToArmorId";
import { resolveArmor } from "../core/blitzkit/resolveThickness";
import { Tankopedia } from "../stores/tankopedia";
import { useArmor } from "./useArmor";
import { useDuelModels } from "./useDuelModels";
import { useHiddenArmorStates } from "./useHiddenArmorStates";

export interface ArmorPlate {
  node: Object3D;
  thickness: number;
}

interface SectionPlates {
  primary: ArmorPlate[];
  spaced: ArmorPlate[];
}

// the protagonist's hull, turret and gun plates, without those of armor
// states that are off
export function useArmorPlates() {
  const tank = Tankopedia.use((state) => state.protagonist.tank);
  const models = useDuelModels("protagonist");
  const { gltf } = useArmor(tank);
  const hiddenStates = useHiddenArmorStates();

  return useMemo(() => {
    const nodes = Object.values(gltf.nodes);

    function platesOf(prefix: string, armor: Armor) {
      const plates: SectionPlates = { primary: [], spaced: [] };

      for (const node of nodes) {
        if (
          !node.name.startsWith(prefix) ||
          hiddenStates.some((state) => node.name.includes(state))
        ) {
          continue;
        }

        const { spaced, thickness } = resolveArmor(
          armor,
          nameToArmorId(node.name)
        );

        plates[spaced ? "spaced" : "primary"].push({ node, thickness });
      }

      return plates;
    }

    const hullPlates = platesOf("hull_", models.tank.armor!);
    const turretPlates = platesOf(
      `turret_${models.turret.model_id.toString().padStart(2, "0")}`,
      models.turret.armor!
    );
    const gunPlates = platesOf(
      `gun_${models.gun.model_id.toString().padStart(2, "0")}`,
      models.gun.armor!
    );

    return { hull: hullPlates, turret: turretPlates, gun: gunPlates };
  }, [gltf, models.tank, models.turret, models.gun, hiddenStates]);
}
