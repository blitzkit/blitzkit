import { createEquipmentDefinitions } from "@blitzkit/core";
import { Cache } from "../cache";
import { ServerBlitzKitAPI4 } from "./4_maps";

export abstract class ServerBlitzKitAPI5 extends ServerBlitzKitAPI4 {
  @Cache()
  async equipment() {
    const definitions = createEquipmentDefinitions(
      this.optionalDevices!.root,
      this.optionalDeviceSlots!.root,
      (name) => this.getString(name),
    );

    return definitions;
  }
}
