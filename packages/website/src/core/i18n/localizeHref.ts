import locales from "@blitzkit/i18n/locales.json";

export function localizeHref(href: string, locale: string) {
  const prefix = locale === locales.default ? "" : `/${locale}`;

  return `${prefix}${href}`;
}
