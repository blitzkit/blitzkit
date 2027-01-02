import { tankParametersPath } from "@blitzkit/core";
import {
  listTankIconPaths,
  readTankIcon,
  resolveTankIcon,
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

  protected async inputs(props: TankIconProps, vfs: AbstractVFS) {
    const paths = await this.iconPaths(props, vfs);
    const icon = await resolveTankIcon(vfs, paths);

    return new Set([tankParametersPath(props.vehicle), icon]);
  }

  // Every path that is tried until one exists
  protected override async existenceInputs(
    props: TankIconProps,
    vfs: AbstractVFS,
  ) {
    const paths = await this.iconPaths(props, vfs);
    const icon = await resolveTankIcon(vfs, paths);

    return new Set(paths.slice(0, paths.indexOf(icon) + 1));
  }

  protected async output({ vehicle, type }: TankIconProps, vfs: AbstractVFS) {
    const { size, density } = TANK_ICONS.get(type)!;
    return await readTankIcon(vfs, vehicle, size, density);
  }

  private async iconPaths({ vehicle, type }: TankIconProps, vfs: AbstractVFS) {
    const { size, density } = TANK_ICONS.get(type)!;
    return await listTankIconPaths(vfs, vehicle, size, density);
  }
}
