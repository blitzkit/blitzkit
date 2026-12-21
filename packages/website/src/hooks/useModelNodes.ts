import { useMemo } from "react";
import { selectModelNodes } from "../core/three/selectModelNodes";
import { Tankopedia } from "../stores/tankopedia";
import { useDuelModels } from "./useDuelModels";
import { useModel } from "./useModel";

// the protagonist's visual model split into its parts
export function useModelNodes() {
  const tank = Tankopedia.use((state) => state.protagonist.tank);
  const models = useDuelModels("protagonist");
  const gltf = useModel(tank);

  const modelNodes = useMemo(
    () =>
      selectModelNodes(
        Object.values(gltf.nodes),
        models.turret.model_id,
        models.gun.model_id,
      ),
    [gltf, models.turret, models.gun],
  );

  return modelNodes;
}
