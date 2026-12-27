import type { AbstractVFS } from "@blitzkit/vfs";
import type { CustomizationYaml } from "../types/customizationYaml";

/**
 * Every customization part's model path by name, without its extension. Parts
 * the client lists but doesn't ship are left out.
 */
export async function readCustomizationParts(vfs: AbstractVFS) {
  const customization = await vfs.yaml<CustomizationYaml>(
    "Data/3d/Customization.yaml",
  );
  const parts = new Map<string, string>();

  for (const { Name, Path } of Object.values(customization)) {
    const path = Path.replace(/\.sc2$/, "");
    const sc2 = await vfs.resolve(`${path}.sc2`);
    const scg = await vfs.resolve(`${path}.scg`);

    if (sc2 !== null && scg !== null) parts.set(Name, path);
  }

  return parts;
}
