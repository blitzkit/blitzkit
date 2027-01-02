import type { AbstractVFS } from "@blitzkit/vfs";
import { Box3, MathUtils, Vector3 } from "three";
import { I_HAT, J_HAT, K_HAT } from "../math/axis";
import { parseHierarchies, Sc2ReadStream } from "../streams/sc2";
import { ScgReadStream } from "../streams/scg";
import { VertexAttribute } from "../streams/scpg";
import type { VehicleDefinitions } from "../types/vehicleDefinitions";

type TurretRotation = VehicleDefinitions["hull"]["turretInitialRotation"];

export function collisionMeshPaths(nation: string, tankKey: string) {
  const path = `Data/3d/Tanks/CollisionMeshes/${nation}-${tankKey}`;
  return { sc2: `${path}.sc2`, scg: `${path}.scg` };
}

// The boxes around each part of a tank's collision mesh, by its lowercase name
export async function readCollisionBoundingBoxes(
  vfs: AbstractVFS,
  nation: string,
  tankKey: string,
  turretRotation: TurretRotation,
) {
  const paths = collisionMeshPaths(nation, tankKey);
  const sc2Bytes = await vfs.file(paths.sc2);
  const scgBytes = await vfs.file(paths.scg);
  const sc2 = new Sc2ReadStream(sc2Bytes.buffer).sc2();
  const scg = new ScgReadStream(scgBytes.buffer).scg();
  const boxes = new Map<string, Box3>();

  parseHierarchies(sc2["#hierarchy"], null, (hierarchy, components) => {
    const name = hierarchy.name.toLowerCase();

    for (const component of components) {
      if (component["comp.typename"] !== "RenderComponent") continue;

      const batch = component["rc.renderObj"]["ro.batches"]["0000"];
      const polygonGroup = scg.get(batch["rb.datasource"]);

      if (polygonGroup === undefined) continue;

      const box = new Box3();

      for (const { attribute, value } of polygonGroup.vertices.flat()) {
        if (attribute !== VertexAttribute.VERTEX) continue;

        const position = new Vector3(...value);

        if (turretRotation !== undefined && name.startsWith("turret")) {
          rotate(position, turretRotation);
        }

        box.expandByPoint(position);
      }

      boxes.set(name, box);
    }

    return null;
  });

  if (!boxes.has("hull")) {
    throw new Error(`Missing hull collision mesh for ${nation}:${tankKey}`);
  }

  return boxes;
}

function rotate(position: Vector3, rotation: NonNullable<TurretRotation>) {
  position
    .applyAxisAngle(I_HAT, -MathUtils.degToRad(rotation.pitch))
    .applyAxisAngle(J_HAT, -MathUtils.degToRad(rotation.roll))
    .applyAxisAngle(K_HAT, -MathUtils.degToRad(rotation.yaw));
}
