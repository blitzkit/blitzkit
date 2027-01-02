import {
  collisionModelPaths,
  extractCollisionModel,
} from "@blitzkit/core/src/models/extractCollisionModel";
import type { AbstractVFS } from "@blitzkit/vfs";
import { NodeIO } from "@gltf-transform/core";
import { AssetMangler } from "../../abstractions/assetMangler";
import { readTankIds } from "../../core/nations";

// Takes tanks as `nation:tankKey`
export class TankCollisionModelsMangler extends AssetMangler<string> {
  name = "tank-collision-models";
  version = 1;

  protected async paths(vfs: AbstractVFS) {
    const tankIds = await readTankIds(vfs);

    return [...tankIds].map(([vehicle, id]) => ({
      path: `tanks/${id}/models/collision.glb`,
      props: vehicle,
    }));
  }

  protected async inputs(vehicle: string) {
    const { sc2, scg } = collisionModelPaths(vehicle);
    return new Set([sc2, scg]);
  }

  protected async output(vehicle: string, vfs: AbstractVFS) {
    const model = await extractCollisionModel(vfs, vehicle);
    const io = new NodeIO();

    return await io.writeBinary(model);
  }
}
