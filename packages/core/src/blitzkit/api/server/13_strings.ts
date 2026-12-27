import type { Strings } from "@blitzkit/i18n";
import locales from "@blitzkit/i18n/locales.json";
import type { DeepPartial } from "@blitzkit/protos";
import { merge } from "lodash-es";
import { ServerBlitzKitAPI12 } from "./12_scripts";

type StringFiles = Record<string, () => Promise<unknown>>;

export abstract class ServerBlitzKitAPI13 extends ServerBlitzKitAPI12 {
  private globbedStrings?: StringFiles;

  // read on first use so constructing the API works in runtimes without import.meta.glob
  private stringFiles() {
    if (this.globbedStrings === undefined) {
      this.globbedStrings = import.meta.glob(
        "../../../../../i18n/strings/*.json",
        { import: "default" },
      ) as StringFiles;
    }

    return this.globbedStrings;
  }

  async strings(locale: string) {
    const files = this.stringFiles();

    const localized = (await files[
      `../../../../../i18n/strings/${locale}.json`
    ]()) as DeepPartial<Strings>;
    const defaults = (await files[
      `../../../../../i18n/strings/${locales.default}.json`
    ]()) as Strings;
    const strings = merge({}, defaults, localized);

    return strings;
  }
}
