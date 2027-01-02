import type { AbstractVFS } from "@blitzkit/vfs";
import type { CustomizationYaml } from "../types/customizationYaml";

export const CUSTOMIZATION_PATH = "Data/3d/Customization.yaml";

// Every part the client lists, shipped or not
export async function listCustomizationParts(vfs: AbstractVFS) {
  const customization = await vfs.yaml<CustomizationYaml>(CUSTOMIZATION_PATH);

  return Object.values(customization).map(({ Name, Path }) => {
    const path = Path.replace(/\.sc2$/, "");

    return { name: Name, path, sc2: `${path}.sc2`, scg: `${path}.scg` };
  });
}

/**
 * Every customization part's model path by name, without its extension. Parts
 * the client lists but doesn't ship are left out.
 */
export async function readCustomizationParts(vfs: AbstractVFS) {
  const listed = await listCustomizationParts(vfs);
  const parts = new Map<string, string>();

  for (const part of listed) {
    const sc2 = await vfs.resolve(part.sc2);
    const scg = await vfs.resolve(part.scg);

    if (sc2 !== null && scg !== null) parts.set(part.name, part.path);
  }

  return parts;
}
