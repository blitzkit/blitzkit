import type { Node } from "@gltf-transform/core";
import { readMapContext, type MapContext } from "./context";
import { prepareScene } from "./prepareScene";
import { buildScene } from "./scene";

export interface MapObject {
  context: MapContext;
  prepared: Awaited<ReturnType<typeof prepareScene>>;
}

// Loads a scene that the client places on the map by itself, by its ~res:/ path
export async function loadObject(target: MapContext, path: string) {
  const scenePath = path.replace(/^~res:\/3d\//, "").replace(/\.sc2$/, "");
  const context = await readMapContext(scenePath, target);
  const prepared = await prepareScene(context);

  return { context, prepared } satisfies MapObject;
}

export function buildObject({ context, prepared }: MapObject, node: Node) {
  buildScene(
    context,
    prepared.materials,
    prepared.animator,
    prepared.script,
    node,
  );
}
