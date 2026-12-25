import { literals } from "@blitzkit/i18n/src/literals";
import { api } from "../../api/dynamic";
import { withErrorWrapper } from "../../hocs/withErrorWrapper";
import { withLocale } from "../../hocs/withLocale";
import { useGalleryEntries } from "../../hooks/useGalleryEntries";
import { useLocale } from "../../hooks/useLocale";
import { useStrings } from "../../hooks/useStrings";
import { BackgroundFilters } from "../../stores/backgroundFilters";
import { BackgroundSort } from "../../stores/backgroundSort";
import { BackgroundCard } from "../BackgroundCard";
import { GalleryResults } from "../GalleryResults";
import styles from "./index.module.css";

const backgrounds = await api.backgrounds();

export const BackgroundSearchResults = withErrorWrapper(withLocale(Content));

function Content() {
  const strings = useStrings();
  const locale = useLocale();
  const filters = BackgroundFilters.use();
  const sort = BackgroundSort.use();
  const entries = useGalleryEntries(backgrounds.groups, filters, sort);
  const label =
    entries.length === 1
      ? strings.backgrounds.count_singular
      : literals(strings.backgrounds.count_plural, {
          count: entries.length.toLocaleString(locale),
        });

  return (
    <GalleryResults
      className={styles.results}
      label={label}
      data={entries}
      Component={BackgroundCard}
    />
  );
}
