import { useMemo } from "react";
import type { Object3D } from "three";
import { Tankopedia } from "../stores/tankopedia";
import { useDuelModels } from "./useDuelModels";
import { useModel } from "./useModel";

interface ModelNodes {
  hull: Object3D[];
  wheels: Object3D[];
  tracks: Object3D[];
  turret: Object3D[];
  gun: Object3D[];
  mask: Object3D[];
}

// the protagonist's visual model split into its parts
export function useModelNodes() {
  const tank = Tankopedia.use((state) => state.protagonist.tank);
  const models = useDuelModels("protagonist");
  const { gltf } = useModel(tank);

  return useMemo(() => {
    const turretName = `turret_${models.turret.model_id
      .toString()
      .padStart(2, "0")}`;
    const gunName = `gun_${models.gun.model_id.toString().padStart(2, "0")}`;
    const maskName = `${gunName}_mask`;
    const nodes: ModelNodes = {
      hull: [],
      wheels: [],
      tracks: [],
      turret: [],
      gun: [],
      mask: [],
    };

    for (const node of Object.values(gltf.nodes)) {
      switch (node.name) {
        case "hull":
          nodes.hull.push(node);
          continue;

        case turretName:
          nodes.turret.push(node);
          continue;

        case gunName:
          nodes.gun.push(node);
          continue;

        case maskName:
          nodes.mask.push(node);
          continue;
      }

      if (node.name.startsWith("chassis_wheel_")) {
        nodes.wheels.push(node);
      } else if (node.name.startsWith("chassis_track_")) {
        nodes.tracks.push(node);
      }
    }

    return nodes;
  }, [gltf, models.turret, models.gun]);
}
