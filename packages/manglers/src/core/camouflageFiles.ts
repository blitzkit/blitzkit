import {
  type CamouflagesXml,
  type CamouflagesXmlEntry,
  type CamouflagesYaml,
  type CamouflagesYamlEntry,
  readSkinPresets,
} from "@blitzkit/core";
import { resolveCustomParts } from "@blitzkit/core/src/models/customPart";
import type { AbstractVFS } from "@blitzkit/vfs";
import {
  CAMOUFLAGES_XML_PATH,
  CAMOUFLAGES_YAML_PATH,
} from "../config/wotbFiles";

export async function readCamouflagesXml(vfs: AbstractVFS) {
  const { root } = await vfs.xml<{ root: CamouflagesXml }>(
    CAMOUFLAGES_XML_PATH,
  );

  return root;
}

export async function readCamouflagesYaml(vfs: AbstractVFS) {
  return await vfs.yaml<CamouflagesYaml>(CAMOUFLAGES_YAML_PATH);
}

export function isAttachment({ kind }: CamouflagesXmlEntry) {
  return kind === "customization";
}

// The tank of a camouflage made for only one, as `nation:tankKey`
export function camouflageTank({ vehicleFilter }: CamouflagesXmlEntry) {
  const { include } = vehicleFilter;

  if (include === undefined || Array.isArray(include)) return null;

  const name = include.vehicle?.name;

  return typeof name === "string" ? name : null;
}

// Some unique camouflages only set the preset for their one tank
export function camouflagePreset(entry: CamouflagesYamlEntry, vehicle: string) {
  const [nation, tankKey] = vehicle.split(":");

  return entry.preset ?? entry.override?.[nation]?.override?.[tankKey]?.preset;
}

// Whether a camouflage made for one tank changes its model. `parts` are those
// of `readCustomizationParts`
export async function changesModel(
  vfs: AbstractVFS,
  entry: CamouflagesYamlEntry,
  vehicle: string,
  parts: Map<string, string>,
) {
  const preset = camouflagePreset(entry, vehicle);

  if (preset !== undefined) {
    const presets = await readSkinPresets(vfs, vehicle);

    if (presets.has(preset)) return true;
  }

  const customParts = resolveCustomParts(entry, vehicle, parts);

  return customParts.some(({ path }) => path !== null);
}
