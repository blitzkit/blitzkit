import type { Armor } from "@blitzkit/core";
import { useMemo } from "react";
import type { Object3D } from "three";
import { nameToArmorId } from "../core/blitzkit/nameToArmorId";
import { resolveArmor } from "../core/blitzkit/resolveThickness";
import { Duel } from "../stores/duel";
import { useArmor } from "./useArmor";
import { useTankModelDefinition } from "./useTankModelDefinition";

export interface ArmorPlate {
  node: Object3D;
  thickness: number;
}

interface SectionPlates {
  primary: ArmorPlate[];
  spaced: ArmorPlate[];
}

// the protagonist's hull, turret and gun plates; nodes whose name contains
// hiddenState are dynamic armor in the other state
export function useArmorPlates(hiddenState: string) {
  const tank = Duel.use((state) => state.protagonist.tank);
  const turret = Duel.use((state) => state.protagonist.turret);
  const gun = Duel.use((state) => state.protagonist.gun);
  const { gltf } = useArmor(tank.id);
  const tankModelDefinition = useTankModelDefinition();

  return useMemo(() => {
    const turretModelDefinition = tankModelDefinition.turrets[turret.id];
    const gunModelDefinition = turretModelDefinition.guns[gun.id];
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

    const hullPlates = platesOf("hull_", tankModelDefinition.armor!);
    const turretPlates = platesOf(
      `turret_${turretModelDefinition.model_id.toString().padStart(2, "0")}`,
      turretModelDefinition.armor!,
    );
    const gunPlates = platesOf(
      `gun_${gunModelDefinition.model_id.toString().padStart(2, "0")}`,
      gunModelDefinition.armor!,
    );

    return { hull: hullPlates, turret: turretPlates, gun: gunPlates };
  }, [gltf, tankModelDefinition, turret.id, gun.id, hiddenState]);
}
