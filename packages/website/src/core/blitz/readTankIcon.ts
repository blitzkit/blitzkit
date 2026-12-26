import {
  NATION_IDS,
  type TankParameters,
  type VehicleDefinitionList,
} from "@blitzkit/core";
import { vfs } from "../blitzkit/vfs";
import { readPackedSprite } from "./readSprite";

export enum TankIconSize {
  Big,
  Small,
}

// The client picks a sprite by screen density through an @2x filename suffix
export enum TankIconDensity {
  Standard,
  Double,
}

export async function readTankIcon(
  id: number,
  size: TankIconSize,
  density = TankIconDensity.Standard,
) {
  const nations = await vfs
    .dir(`Data/XML/item_defs/vehicles`)
    .then((files) => files.filter((nation) => nation !== "common"));

  for (const nation of nations) {
    const tanks = await vfs.xml<{ root: VehicleDefinitionList }>(
      `Data/XML/item_defs/vehicles/${nation}/list.xml`,
    );

    for (const tankKey in tanks.root) {
      const tank = tanks.root[tankKey];

      if (tankKey.includes("tutorial_bot")) continue;

      const nationVehicleId = tank.id;
      const tankId = (nationVehicleId << 8) + (NATION_IDS[nation] << 4) + 1;

      if (tankId !== id) continue;

      const parameters = await vfs.yaml<TankParameters>(
        `Data/3d/Tanks/Parameters/${nation}/${tankKey}.yaml`,
      );
      let iconPath: string;

      switch (size) {
        case TankIconSize.Big:
          iconPath = parameters.resourcesPath.bigIconPath;

          break;

        case TankIconSize.Small:
          iconPath = parameters.resourcesPath.smallIconPath;

          break;
      }

      let suffix: string;

      switch (density) {
        case TankIconDensity.Standard:
          suffix = "";

          break;

        case TankIconDensity.Double:
          suffix = "@2x";

          break;
      }

      const basePath = iconPath.replace(/\..+/, "");
      let path = `${basePath}${suffix}.packed.webp`;
      const resolvedPath = await vfs.resolve(path);

      // Some clients ship a sprite without its @2x version
      if (resolvedPath === null) path = `${basePath}.packed.webp`;

      return await readPackedSprite(path);
    }
  }

  throw new Error(`Tank ${id} not found`);
}
