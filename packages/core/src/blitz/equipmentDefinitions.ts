import {
  EquipmentDefinitions,
  type EquipmentSlot,
  type I18nString,
} from "@blitzkit/protos";
import type { OptionalDeviceSlots } from "../types/optionalDeviceSlots";
import type { OptionalDevices } from "../types/optionalDevices";
import { resolveItemDescription } from "./itemDescription";

// Equipment goes by optional devices in the game files
export function createEquipmentDefinitions(
  devices: OptionalDevices,
  { presets }: OptionalDeviceSlots,
  getString: (name: string) => I18nString,
) {
  const definitions = EquipmentDefinitions.create();

  for (const [key, device] of Object.entries(devices)) {
    // A number beside the devices, not one of them
    if (key === "nextAvailableId") continue;

    const name = getString(device.userString);
    const description = resolveItemDescription(
      device,
      getString(device.description),
    );

    definitions.equipments[device.id] = { name, description };
  }

  for (const [key, levels] of Object.entries(presets)) {
    if (key === "emptyPreset") continue;

    const slots = Object.values(levels)
      .flatMap((level) => Object.values(level))
      .map(
        ({ device0, device1 }) =>
          ({
            options: [devices[device0].id, devices[device1].id],
          }) satisfies EquipmentSlot,
      );

    definitions.presets[key] = { slots };
  }

  return definitions;
}
