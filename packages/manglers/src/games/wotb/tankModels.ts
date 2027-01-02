import {
  listTankModelFiles,
  readTankModel,
} from "@blitzkit/core/src/models/tankModel";
import type { AbstractVFS } from "@blitzkit/vfs";
import { AssetMangler } from "../../abstractions/assetMangler";
import { readTankIds } from "../../core/nations";

// Takes tanks as `nation:tankKey`
export class TankModelsMangler extends AssetMangler<string> {
  name = "tank-models";
  version = 2;

  protected async paths(vfs: AbstractVFS) {
    const tankIds = await readTankIds(vfs);

    return [...tankIds].map(([vehicle, id]) => ({
      path: `tanks/${id}/models/model.glb`,
      props: vehicle,
    }));
  }

  protected async inputs(vehicle: string, vfs: AbstractVFS) {
    const { read } = await listTankModelFiles(vfs, vehicle);
    return read;
  }

  protected override async existenceInputs(vehicle: string, vfs: AbstractVFS) {
    const { missing } = await listTankModelFiles(vfs, vehicle);
    return missing;
  }

  protected async output(vehicle: string, vfs: AbstractVFS) {
    return await readTankModel(vfs, vehicle);
  }
}
