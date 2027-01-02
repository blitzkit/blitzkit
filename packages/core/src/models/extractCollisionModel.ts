import type { AbstractVFS } from "@blitzkit/vfs";
import { Document, Node, Scene } from "@gltf-transform/core";
import { parseHierarchies, Sc2ReadStream, ScgReadStream } from "../streams";
import { polyfillAttributes } from "./polyfillAttributes";
import { Sc2ComponentHandler } from "./sc2Components";

// `vehicle` is `nation:tankKey`
export function collisionModelPaths(vehicle: string) {
  const path = `Data/3d/Tanks/CollisionMeshes/${vehicle.replace(":", "-")}`;

  return { sc2: `${path}.sc2`, scg: `${path}.scg` };
}

export async function extractCollisionModel(vfs: AbstractVFS, vehicle: string) {
  const paths = collisionModelPaths(vehicle);
  const sc2 = new Sc2ReadStream(
    (await vfs.file(paths.sc2)).buffer as ArrayBuffer,
  ).sc2();
  const scg = new ScgReadStream(
    (await vfs.file(paths.scg)).buffer as ArrayBuffer,
  ).scg();
  const document = new Document();
  const scene = document.createScene();
  const buffer = document.createBuffer();
  const handler = new Sc2ComponentHandler({
    document,
    buffer,
    scg,
    render: { kind: "collision" },
    strict: true,
  });

  parseHierarchies<Scene | Node>(
    sc2["#hierarchy"],
    scene,
    (hierarchy, components, parent) => {
      /**
       * Consumers (nameToArmorId and friends) expect a flat list of
       * `<hierarchy>_armor_<n>` nodes under the scene, so the hierarchy node
       * is only a scratch holder: its armor children are hoisted out of it
       * and it is never attached.
       */
      const holder = document.createNode(hierarchy.name);

      handler.handle(hierarchy, components, holder);
      holder.listChildren().forEach((armor) => scene.addChild(armor));

      return parent;
    },
  );

  polyfillAttributes(document, buffer);

  return document;
}
