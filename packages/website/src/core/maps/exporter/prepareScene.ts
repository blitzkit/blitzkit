import { bufferToBigInt } from "@blitzkit/core";
import { createAnimator, loadMotions } from "./animation";
import type { DataNode, MapContext } from "./context";
import { createMaterialResolver } from "./materials";
import { compileScript } from "./script";
import { createTextureLoader } from "./textures";

function dataNodesNamed(dataNodes: DataNode[], name: string) {
  return new Map(
    dataNodes
      .filter((node) => node["##name"] === name)
      .map((node) => [bufferToBigInt(node["#id"]), node]),
  );
}

// Everything buildScene needs of a scene file
export async function prepareScene(context: MapContext) {
  const hierarchy = context.sc2["#hierarchy"];
  const materialNodes = dataNodesNamed(context.dataNodes, "NMaterial");
  const animationData = dataNodesNamed(context.dataNodes, "AnimationData");

  const textures = createTextureLoader(context);
  const materials = createMaterialResolver(context, materialNodes, textures);

  await materials.preload();

  const motions = await loadMotions(context, hierarchy);
  const animator = createAnimator(context, animationData, motions);
  const script = compileScript(hierarchy, animator);

  return { materialNodes, textures, materials, animator, script };
}
