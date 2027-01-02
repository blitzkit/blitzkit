import {
  listTankIconFiles,
  readTankIcon,
} from "@blitzkit/core/src/images/tankIcons";
import type { AbstractVFS } from "@blitzkit/vfs";
import { AssetMangler } from "../../abstractions/assetMangler";
import { TANK_ICONS } from "../../config/tankIcons";
import { readTankIds } from "../../core/nations";

interface TankIconProps {
  // `nation:tankKey`
  vehicle: string;
  type: string;
}

export class TankIconsMangler extends AssetMangler<TankIconProps> {
  name = "tank-icons";
  version = 1;

  protected async paths(vfs: AbstractVFS) {
    const tankIds = await readTankIds(vfs);

    return [...tankIds].flatMap(([vehicle, id]) =>
      [...TANK_ICONS.keys()].map((type) => ({
        path: `tanks/${id}/icons/${type}.webp`,
        props: { vehicle, type },
      })),
    );
  }

  protected async inputs({ vehicle, type }: TankIconProps, vfs: AbstractVFS) {
    const { size, density } = TANK_ICONS.get(type)!;
    const { read } = await listTankIconFiles(vfs, vehicle, size, density);

    return read;
  }

  protected override async existenceInputs(
    { vehicle, type }: TankIconProps,
    vfs: AbstractVFS,
  ) {
    const { size, density } = TANK_ICONS.get(type)!;
    const { checked } = await listTankIconFiles(vfs, vehicle, size, density);

    return checked;
  }

  protected async output({ vehicle, type }: TankIconProps, vfs: AbstractVFS) {
    const { size, density } = TANK_ICONS.get(type)!;
    return await readTankIcon(vfs, vehicle, size, density);
  }
}
