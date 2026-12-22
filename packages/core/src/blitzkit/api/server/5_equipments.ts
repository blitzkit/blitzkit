import { EquipmentDefinitions, EquipmentSlot } from "@blitzkit/protos";
import { Cache } from "../cache";
import { ServerBlitzKitAPI4 } from "./4_maps";

export abstract class ServerBlitzKitAPI5 extends ServerBlitzKitAPI4 {
  @Cache()
  async equipment() {
    const equipmentDefinitions = EquipmentDefinitions.create();

    Object.entries(this.optionalDevices!.root).forEach(
      ([optionalDeviceKey, optionalDeviceEntry]) => {
        if (optionalDeviceKey === "nextAvailableId") return;

        equipmentDefinitions.equipments[optionalDeviceEntry.id] = {
          name: this.getString(optionalDeviceEntry.userString),
          description: this.getString(optionalDeviceEntry.description),
          display_params: this.parseDisplayParams(optionalDeviceEntry),
        };
      },
    );

    Object.entries(this.optionalDeviceSlots!.root.presets).forEach(
      ([optionalDeviceSlotKey, optionalDeviceSlotEntry]) => {
        if (optionalDeviceSlotKey === "emptyPreset") return;

        equipmentDefinitions.presets[optionalDeviceSlotKey] = {
          slots: Object.values(optionalDeviceSlotEntry)
            .map((level) => {
              return Object.values(level).map((options) => {
                return {
                  options: [
                    this.optionalDevices!.root[options.device0].id,
                    this.optionalDevices!.root[options.device1].id,
                  ],
                } satisfies EquipmentSlot;
              });
            })
            .flat(),
        };
      },
    );

    return equipmentDefinitions;
  }
}
