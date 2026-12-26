import locales from "@blitzkit/i18n/locales.json";
import { I18nString, type GalleryGroup } from "@blitzkit/protos";
import fuzzysort from "fuzzysort";
import { deburr } from "lodash-es";
import { useMemo } from "react";
import { SortDirection } from "../stores/tankopediaPersistent";
import type { GalleryFilters } from "../types/galleryFilters";
import { GallerySortBy, type GallerySort } from "../types/gallerySort";
import { useLocale } from "./useLocale";
import { useUnwrapper } from "./useUnwrapper";

export interface GalleryEntry {
  key: string;
  title: string;
  group: GalleryGroup;
}

interface GallerySearchable {
  entry: GalleryEntry;
  title: I18nString;
  title_deburr: I18nString;
}

const SEARCH_KEYS = [
  "entry.key",

  ...locales.supported
    .map(({ locale }) => [
      `title.locales.${locale}`,
      `title_deburr.locales.${locale}`,
    ])
    .flat(),
];

// The groups as cards, narrowed by the filters every gallery shares and sorted
// unless searching, which dissolves the groups into their items and orders
// those by relevance
export function useGalleryEntries(
  groups: GalleryGroup[],
  filters: GalleryFilters,
  sort: GallerySort,
) {
  const locale = useLocale();
  const unwrap = useUnwrapper();

  const searchable = useMemo(() => {
    const grouped = groups.map((group) => {
      const title = group.title!;
      const entry = {
        key: group.items[0].name,
        title: unwrap(title),
        group,
      } satisfies GalleryEntry;

      return toSearchable(entry, title);
    });

    const dissolved = groups.flatMap((group) =>
      group.items.map((item) => {
        const title = item.title ?? group.title!;
        const entry = {
          key: item.name,
          title: unwrap(title),
          group: { title, items: [item] },
        } satisfies GalleryEntry;

        return toSearchable(entry, title);
      }),
    );

    return { grouped, dissolved };
  }, [groups, locale]);

  const collator = useMemo(() => new Intl.Collator(locale), [locale]);

  const galleryEntries = useMemo(() => {
    const { grades, animated, search } = filters;
    const pool = search === null ? searchable.grouped : searchable.dissolved;
    const narrowed = pool.filter(
      ({ entry: { group } }) =>
        (grades.length === 0 ||
          group.items.some((item) => grades.includes(item.grade))) &&
        (!animated || group.items.some((item) => item.animated)),
    );

    if (search !== null) {
      return fuzzysort
        .go(search, narrowed, { keys: SEARCH_KEYS })
        .map((result) => result.obj.entry);
    }

    const entries = narrowed.map(({ entry }) => entry);

    switch (sort.by) {
      // Groups arrive newest first, by descending id
      case GallerySortBy.DateAdded:
        if (sort.direction === SortDirection.Ascending) entries.reverse();

        break;

      case GallerySortBy.Alphabetical:
        entries.sort((a, b) => collator.compare(a.title, b.title));

        if (sort.direction === SortDirection.Descending) entries.reverse();

        break;
    }

    return entries;
  }, [searchable, filters, sort, collator]);

  return galleryEntries;
}

function toSearchable(entry: GalleryEntry, title: I18nString) {
  const title_deburr = I18nString.create();

  Object.entries(title.locales).forEach(([key, value]) => {
    title_deburr.locales[key] = deburr(value);
  });

  return { entry, title, title_deburr } satisfies GallerySearchable;
}
