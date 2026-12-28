import type { SC2, SceneComponentName, SceneComponentOf } from "@blitzkit/core";

export function findSceneComponent<Name extends SceneComponentName>(
  sc2: SC2,
  name: Name,
) {
  return Object.values(sc2["#sceneComponentSets"].Default).find(
    (component): component is SceneComponentOf<Name> =>
      component["comp.typename"] === name,
  );
}
