import {
  createEquipmentDefinitions,
  type OptionalDevices,
  type OptionalDeviceSlots,
} from "@blitzkit/core";
import { EquipmentDefinitions } from "@blitzkit/protos";
import type { AbstractVFS } from "@blitzkit/vfs";
import { AssetMangler } from "../../abstractions/assetMangler";
import {
  OPTIONAL_DEVICE_SLOTS_PATH,
  OPTIONAL_DEVICES_PATH,
} from "../../config/wotbFiles";
import { GameStrings } from "../../core/gameStrings";

export class EquipmentMangler extends AssetMangler<null> {
  name = "equipment";
  version = 1;

  protected async paths() {
    return [{ path: "definitions/equipment.pb", props: null }];
  }

  protected async inputs() {
    return new Set([
      OPTIONAL_DEVICES_PATH,
      OPTIONAL_DEVICE_SLOTS_PATH,
      ...GameStrings.paths(),
    ]);
  }

  protected async output(_: null, vfs: AbstractVFS) {
    const strings = await GameStrings.read(vfs);
    const devices = await vfs.xml<{ root: OptionalDevices }>(
      OPTIONAL_DEVICES_PATH,
    );
    const slots = await vfs.xml<{ root: OptionalDeviceSlots }>(
      OPTIONAL_DEVICE_SLOTS_PATH,
    );

    const definitions = createEquipmentDefinitions(
      devices.root,
      slots.root,
      (name) => strings.get(name),
    );

    return EquipmentDefinitions.encode(definitions).finish();
  }
}
