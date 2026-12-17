import { literals } from "@blitzkit/i18n/src/literals";
import { useMemo } from "react";
import { api } from "../../api/dynamic";
import { withErrorWrapper } from "../../hocs/withErrorWrapper";
import { withLocale } from "../../hocs/withLocale";
import { useGalleryEntries } from "../../hooks/useGalleryEntries";
import { useLocale } from "../../hooks/useLocale";
import { useStrings } from "../../hooks/useStrings";
import { AvatarFilters } from "../../stores/avatarFilters";
import { AvatarSort } from "../../stores/avatarSort";
import { AvatarCard } from "../AvatarCard";
import { GalleryResults } from "../GalleryResults";
import styles from "./index.module.css";

const avatars = await api.avatars();

export const AvatarSearchResults = withErrorWrapper(withLocale(Content));

// TODO: verify all radix theme compoientns are gone

function Content() {
  const strings = useStrings();
  const locale = useLocale();
  const filters = AvatarFilters.use();
  const sort = AvatarSort.use();
  const entries = useGalleryEntries(avatars.groups, filters, sort);

  // None selected shows every category
  const shown = useMemo(() => {
    const { categories } = filters;

    if (categories.length === 0) return entries;

    return entries.filter(({ group }) =>
      group.items.some(
        (item) =>
          item.category !== undefined && categories.includes(item.category),
      ),
    );
  }, [entries, filters]);

  const label =
    shown.length === 1
      ? strings.avatars.count_singular
      : literals(strings.avatars.count_plural, {
          count: shown.length.toLocaleString(locale),
        });

  return (
    <GalleryResults
      className={styles.results}
      label={label}
      data={shown}
      Component={AvatarCard}
    />
  );
}
