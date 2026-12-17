import type { BaseStuff } from "../../../blitz/baseStuff";
import { CookedResource, getCookedResource } from "../../cookedResources";
import { parseMetadataDat } from "../../parseMetadataDat";
import { Cache } from "../cache";
import { ServerBlitzKitAPI13 } from "./13_strings";

export abstract class ServerBlitzKitAPI14 extends ServerBlitzKitAPI13 {
  // Without a cooked base stuff or a client cache it's empty and the tools
  // built on it show nothing
  @Cache()
  async baseStuff() {
    const dat = await getCookedResource(CookedResource.BaseStuff);

    if (dat === null) return {} satisfies BaseStuff;

    return parseMetadataDat(dat) as BaseStuff;
  }
}
