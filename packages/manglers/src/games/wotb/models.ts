import {
  collisionMeshPaths,
  createModelDefinitions,
  tankParametersPath,
} from "@blitzkit/core";
import { ModelDefinitions } from "@blitzkit/protos";
import type { AbstractVFS } from "@blitzkit/vfs";
import { AssetMangler } from "../../abstractions/assetMangler";
import { readNations } from "../../core/nations";
import { listVehicles, vehicleInputs } from "../../core/vehicleInputs";

export class ModelsMangler extends AssetMangler<null> {
  name = "models";
  version = 1;

  protected async paths() {
    return [{ path: "definitions/models.pb", props: null }];
  }

  protected async inputs(_: null, vfs: AbstractVFS) {
    const vehicles = await listVehicles(vfs);
    const shared = await vehicleInputs(vfs);

    return new Set([
      ...shared,
      ...vehicles.flatMap(({ nation, tankKey }) => {
        const { sc2, scg } = collisionMeshPaths(nation, tankKey);
        return [tankParametersPath(`${nation}:${tankKey}`), sc2, scg];
      }),
    ]);
  }

  protected async output(_: null, vfs: AbstractVFS) {
    const nations = await readNations(vfs);
    const definitions = await createModelDefinitions(vfs, nations);

    return ModelDefinitions.encode(definitions).finish();
  }
}
