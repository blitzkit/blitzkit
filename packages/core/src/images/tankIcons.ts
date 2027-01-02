import type { AbstractVFS } from "@blitzkit/vfs";
import { tankParametersPath } from "../blitz/skinPresets";
import type { TankParameters } from "../types/tankParameters";
import { readPackedSprite } from "./readPackedSprite";

export enum TankIconSize {
  Big,
  Small,
}

// The client picks a sprite by screen density through an @2x filename suffix
export enum TankIconDensity {
  Standard,
  Double,
}

// Takes a tank as `nation:tankKey`. The first path that exists is its icon,
// since some clients ship a sprite without its @2x version
export async function listTankIconPaths(
  vfs: AbstractVFS,
  vehicle: string,
  size: TankIconSize,
  density: TankIconDensity,
) {
  const { resourcesPath } = await vfs.yaml<TankParameters>(
    tankParametersPath(vehicle),
  );
  let path: string;

  switch (size) {
    case TankIconSize.Big:
      path = resourcesPath.bigIconPath;
      break;

    case TankIconSize.Small:
      path = resourcesPath.smallIconPath;
      break;
  }

  const basePath = path.replace(/\..+/, "");
  const standard = `${basePath}.packed.webp`;

  switch (density) {
    case TankIconDensity.Standard:
      return [standard];

    case TankIconDensity.Double:
      return [`${basePath}@2x.packed.webp`, standard];
  }
}

export async function resolveTankIcon(vfs: AbstractVFS, paths: string[]) {
  for (const path of paths) {
    const resolved = await vfs.resolve(path);
    if (resolved !== null) return path;
  }

  throw new Error(`No tank icon at ${paths.join(" or ")}`);
}

export async function readTankIcon(
  vfs: AbstractVFS,
  vehicle: string,
  size: TankIconSize,
  density: TankIconDensity,
) {
  const paths = await listTankIconPaths(vfs, vehicle, size, density);
  const path = await resolveTankIcon(vfs, paths);

  return await readPackedSprite(vfs, path);
}

// What `readTankIcon` reads, and the paths it checks until one exists
export async function listTankIconFiles(
  vfs: AbstractVFS,
  vehicle: string,
  size: TankIconSize,
  density: TankIconDensity,
) {
  const paths = await listTankIconPaths(vfs, vehicle, size, density);
  const icon = await resolveTankIcon(vfs, paths);

  return {
    read: new Set([tankParametersPath(vehicle), icon]),
    checked: new Set(paths.slice(0, paths.indexOf(icon) + 1)),
  };
}
