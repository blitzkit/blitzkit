import type { CustomizationYaml } from "@blitzkit/core";
import { vfs } from "./vfs";

const customization = await vfs.yaml<CustomizationYaml>(
  "Data/3d/Customization.yaml",
);

// every customization part's model path, without its extension, by name
export const customizationParts = new Map(
  Object.values(customization).map(({ Name, Path }) => [
    Name,
    Path.replace(/\.sc2$/, ""),
  ]),
);

const partChecks = new Map<string, Promise<boolean>>();

async function checkCustomizationPart(name: string) {
  if (!customizationParts.has(name)) return false;

  const path = customizationParts.get(name)!;
  const sc2 = await vfs.resolve(`${path}.sc2`);
  const scg = await vfs.resolve(`${path}.scg`);

  return sc2 !== null && scg !== null;
}

// the client lists some parts it doesn't ship
export function hasCustomizationPart(name: string) {
  if (!partChecks.has(name)) {
    partChecks.set(name, checkCustomizationPart(name));
  }

  return partChecks.get(name)!;
}
