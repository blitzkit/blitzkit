import { alias } from "@blitzkit/core";
import type { TankDefinition } from "@blitzkit/protos";
import { MODULE_KIND_NAMES } from "../../config/modules";
import { ModuleKind } from "../../types/modules";

const availability = new Map<number, Promise<boolean>>();
const meshKinds = new Map<string, ModuleKind>();

for (const [kind, { blitzkit, game = [blitzkit] }] of MODULE_KIND_NAMES) {
  for (const meshName of game) meshKinds.set(meshName, kind);
}

export function modulesModelPath({ nation, dev_name }: TankDefinition) {
  return alias("models_modules", `${nation}/${dev_name}.glb`);
}

// the modules data set is old and does not cover every tank
export function hasModulesModel(tank: TankDefinition) {
  if (!availability.has(tank.id)) {
    availability.set(tank.id, probeModulesModel(tank));
  }

  return availability.get(tank.id)!;
}

async function probeModulesModel(tank: TankDefinition) {
  const response = await fetch(modulesModelPath(tank), { method: "HEAD" });

  switch (response.status) {
    case 404:
      return false;

    case 200:
      return true;

    default:
      throw new Error(
        `Unexpected status ${response.status} for ${modulesModelPath(tank)}`,
      );
  }
}

// GLTFLoader renames repeated node names to name_1, name_2, ..., and crew
// members of one role are numbered the same way (gunner, gunner_1, ...)
const LOADER_DEDUPE_SUFFIX = /(_\d+)+$/;

export function moduleKindOfMesh(name: string) {
  const meshName = name.replace(LOADER_DEDUPE_SUFFIX, "");

  if (meshKinds.has(meshName)) return meshKinds.get(meshName)!;
  if (name.startsWith("armor_")) return ModuleKind.Armor;

  // TODO: port the remaining module mesh names of other tanks
  throw new Error(`Unknown module mesh "${name}"`);
}
