import locales from "@blitzkit/i18n/locales.json";
import { I18nString } from "@blitzkit/protos";

export function defaultLocaleString(string: string) {
  return {
    locales: { [locales.default]: string },
  } satisfies I18nString;
}
