import { defaultLocaleString } from "@blitzkit/i18n";
import locales from "@blitzkit/i18n/locales.json";
import type { BlitzStrings } from "../types/blitzStrings";

// Takes the game strings of every locale. A missing string shows its name, and
// only the locales that differ from the default one are kept
export function resolveGameString(
  strings: Record<string, BlitzStrings>,
  name: string,
) {
  const defaultString = strings[locales.default][name] ?? name;
  const string = defaultLocaleString(defaultString);

  for (const { locale } of locales.supported) {
    const localizedString = strings[locale][name] ?? defaultString;

    if (localizedString === defaultString) continue;

    string.locales[locale] = localizedString;
  }

  return string;
}
