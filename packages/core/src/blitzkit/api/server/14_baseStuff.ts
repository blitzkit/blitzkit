import locales from "@blitzkit/i18n/locales.json";
import type { BaseStuff } from "../../../blitz/baseStuff";
import { CookedResource, getCookedResource } from "../../cookedResources";
import { parseMetadataDat } from "../../parseMetadataDat";
import { Cache } from "../cache";
import { ServerBlitzKitAPI13 } from "./13_strings";

const STRING_FIELDS = [
  "titleString",
  "descriptionString",
  "featuresString",
  "obtainingMethods",
] as const;

export abstract class ServerBlitzKitAPI14 extends ServerBlitzKitAPI13 {
  // Without a cooked base stuff or a client cache it's empty and the tools
  // built on it show nothing
  @Cache()
  async baseStuff() {
    const dat = await getCookedResource(CookedResource.BaseStuff);

    if (dat === null) return {} satisfies BaseStuff;

    const baseStuff = parseMetadataDat(dat) as BaseStuff;
    const strings = this.stringsI18n[locales.default];

    // Items without a text either name no string or name a blank one
    for (const [info] of Object.values(baseStuff)) {
      for (const field of STRING_FIELDS) {
        const name = info[field];

        if (name === undefined) continue;
        if (name === "" || strings[name] === "") delete info[field];
      }
    }

    return baseStuff;
  }
}
