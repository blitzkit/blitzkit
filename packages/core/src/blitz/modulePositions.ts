import type { ModulePosition } from "@blitzkit/protos";
import type { AbstractVFS } from "@blitzkit/vfs";
import { LAYOUT_MODULE_KINDS } from "../config/blitzModuleTypeToBlitzkit";
import type { TechTreeLayoutYaml } from "../types/techTreeLayoutYaml";
import { type NationVehicles, resolveModuleId } from "./nationVehicles";

export function moduleLayoutPath(nation: string, tankKey: string) {
  return `Data/Configs/TechTree/${nation}/${tankKey}.yaml`;
}

// The client lays modules out automatically unless the tank has its own file,
// in which case every cell is placed by hand
export async function readModulePositions(
  vfs: AbstractVFS,
  vehicles: NationVehicles,
  tankKey: string,
) {
  const path = moduleLayoutPath(vehicles.nation, tankKey);
  const positions: ModulePosition[] = [];
  const resolved = await vfs.resolve(path);

  if (resolved === null) return positions;

  const layout = await vfs.yaml<TechTreeLayoutYaml>(path);

  for (const [key, { position }] of Object.entries(layout.modules ?? {})) {
    // Keys look like `#vehicleGun:_85mm_S-53`
    const [kind, name] = key.replace(/^#/, "").split(":");

    if (!LAYOUT_MODULE_KINDS.has(kind)) {
      throw new Error(`Unknown module kind in ${path}: ${kind}`);
    }

    const type = LAYOUT_MODULE_KINDS.get(kind)!;

    positions.push({
      id: resolveModuleId(vehicles, type, name),
      type,
      position: { x: position[0], y: position[1] },
    });
  }

  return positions;
}
