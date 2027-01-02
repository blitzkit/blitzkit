import { type BlitzStrings, resolveGameString } from "@blitzkit/core";
import locales from "@blitzkit/i18n/locales.json";
import type { AbstractVFS } from "@blitzkit/vfs";
import { STRINGS_FOLDER, WEB_STRINGS_FOLDER } from "../config/wotbFiles";

// Every supported locale's strings, the shipped ones over those on the web
export class GameStrings {
  private constructor(private strings: Record<string, BlitzStrings>) {}

  static paths() {
    return locales.supported.flatMap((supported) => {
      const file = GameStrings.file(supported);
      return [`${WEB_STRINGS_FOLDER}/${file}`, `${STRINGS_FOLDER}/${file}`];
    });
  }

  static async read(vfs: AbstractVFS) {
    const strings: Record<string, BlitzStrings> = {};

    for (const supported of locales.supported) {
      const file = GameStrings.file(supported);
      const web = await GameStrings.parse(vfs, `${WEB_STRINGS_FOLDER}/${file}`);
      const shipped = await GameStrings.parse(vfs, `${STRINGS_FOLDER}/${file}`);

      strings[supported.locale] = {
        ...web,
        ...shipped,
      };
    }

    return new GameStrings(strings);
  }

  get(name: string) {
    return resolveGameString(this.strings, name);
  }

  private static file(supported: (typeof locales.supported)[number]) {
    return `${supported.variant_blitz_strings ?? supported.locale}.yaml`;
  }

  // Over 100 times faster than the parser behind `vfs.yaml`
  private static async parse(vfs: AbstractVFS, path: string) {
    const text = await vfs.text(path);
    return Bun.YAML.parse(text) as BlitzStrings;
  }
}
