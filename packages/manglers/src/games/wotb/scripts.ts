import {
  CommonItemKind,
  commonItemsListPath,
  type ConsumablesCommon,
  createScripts,
  listCommonItemPaths,
  type OptionalDevices,
  type ProvisionsCommon,
  readCommonItems,
} from "@blitzkit/core";
import type { AbstractVFS } from "@blitzkit/vfs";
import { AssetMangler } from "../../abstractions/assetMangler";
import { OPTIONAL_DEVICES_PATH } from "../../config/wotbFiles";

const encoder = new TextEncoder();

export class ScriptsMangler extends AssetMangler<null> {
  name = "scripts";
  version = 1;

  protected async paths() {
    return [{ path: "definitions/scripts.json", props: null }];
  }

  protected async inputs(_: null, vfs: AbstractVFS) {
    const consumables = await listCommonItemPaths(
      vfs,
      CommonItemKind.Consumables,
      true,
    );
    const provisions = await listCommonItemPaths(
      vfs,
      CommonItemKind.Provisions,
      true,
    );

    return new Set([
      OPTIONAL_DEVICES_PATH,
      commonItemsListPath(CommonItemKind.Consumables),
      ...consumables,
      commonItemsListPath(CommonItemKind.Provisions),
      ...provisions,
    ]);
  }

  protected async output(_: null, vfs: AbstractVFS) {
    const devices = await vfs.xml<{ root: OptionalDevices }>(
      OPTIONAL_DEVICES_PATH,
    );
    const consumables = await readCommonItems<ConsumablesCommon>(
      vfs,
      CommonItemKind.Consumables,
      true,
    );
    const provisions = await readCommonItems<ProvisionsCommon>(
      vfs,
      CommonItemKind.Provisions,
      true,
    );

    const scripts = createScripts(devices.root, consumables, provisions);
    const json = JSON.stringify(scripts);

    return encoder.encode(json);
  }
}
