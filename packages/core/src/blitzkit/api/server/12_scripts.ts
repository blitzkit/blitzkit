import {
  CommonItemKind,
  type ConsumablesCommon,
  createScripts,
  type ProvisionsCommon,
  readCommonItems,
} from "@blitzkit/core";
import { Cache } from "../cache";
import { ServerBlitzKitAPI11 } from "./11_backgrounds";

export abstract class ServerBlitzKitAPI12 extends ServerBlitzKitAPI11 {
  @Cache()
  async scripts() {
    const consumables = await readCommonItems<ConsumablesCommon>(
      this.vfs,
      CommonItemKind.Consumables,
      true,
    );
    const provisions = await readCommonItems<ProvisionsCommon>(
      this.vfs,
      CommonItemKind.Provisions,
      true,
    );
    const scripts = createScripts(
      this.optionalDevices!.root,
      consumables,
      provisions,
    );

    return scripts;
  }
}
