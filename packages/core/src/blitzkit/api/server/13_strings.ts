import { Strings } from "@blitzkit/i18n";
import locales from "@blitzkit/i18n/locales.json";
import { DeepPartial } from "@blitzkit/protos";
import { merge } from "lodash-es";
import { ServerBlitzKitAPI12 } from "./12_scripts";

export abstract class ServerBlitzKitAPI13 extends ServerBlitzKitAPI12 {
  private globbedStrings = import.meta.glob(
    "../../../../../i18n/strings/*.json",
    { import: "default" },
  );

  async strings(locale: string) {
    const localized = (await this.globbedStrings[
      `../../../../../i18n/strings/${locale}.json`
    ]()) as DeepPartial<Strings>;
    const defaults = (await this.globbedStrings[
      `../../../../../i18n/strings/${locales.default}.json`
    ]()) as Strings;
    const strings = merge({}, defaults, localized);

    return strings;
  }
}
