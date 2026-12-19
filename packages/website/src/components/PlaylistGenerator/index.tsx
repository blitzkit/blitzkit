import { tankIcon } from "@blitzkit/core";
import { literals } from "@blitzkit/i18n";
import { ChevronRightIcon } from "@radix-ui/react-icons";
import { useEffect } from "react";
import { api } from "../../api/dynamic";
import { generatePlaylist } from "../../core/blitzkit/generatePlaylist";
import { withErrorWrapper } from "../../hocs/withErrorWrapper";
import { withLocale } from "../../hocs/withLocale";
import { useFilteredTanks } from "../../hooks/useFilteredTanks";
import { useLocale } from "../../hooks/useLocale";
import { usePlaylistGenerated } from "../../hooks/usePlaylistGenerated";
import { useStrings } from "../../hooks/useStrings";
import { useUnwrapper } from "../../hooks/useUnwrapper";
import { App } from "../../stores/app";
import { TankFilters } from "../../stores/tankFilters";
import { Button } from "../Button";
import { LazyImage } from "../LazyImage";
import { LinkI18n } from "../LinkI18n";
import { Section } from "../Section";
import { TankSearchFilters } from "../TankSearchFilters";
import { TankSearchNoResults } from "../TankSearchNoResults";
import { Text } from "../Text";
import styles from "./index.module.css";

const tankDefinitions = await api.tanks();
const tanks = Object.values(tankDefinitions.tanks);

const POOL_PREVIEW_SIZE = 60;

export const PlaylistGenerator = withLocale(withErrorWrapper(Content));

function Content() {
  const generated = usePlaylistGenerated();

  if (generated) return null;

  return <Generator />;
}

function Generator() {
  const strings = useStrings();
  const locale = useLocale();
  const unwrap = useUnwrapper();
  const filters = TankFilters.use();
  const wargaming = App.useDeferred(
    (state) => state.logins.wargaming,
    undefined,
  );
  const filtered = useFilteredTanks(tanks, filters, wargaming?.id);

  useEffect(() => {
    if (wargaming === undefined) return;

    TankFilters.mutate((draft) => {
      draft.showOwned = true;
      draft.showUnowned = false;
    });
  }, [wargaming?.id]);
  const preview = filtered.slice(0, POOL_PREVIEW_SIZE);

  return (
    <Section className={styles.section}>
      <div className={styles.generator}>
        <TankSearchFilters locale={locale} />

        <div className={styles.preview}>
          {filtered.length === 0 && <TankSearchNoResults />}

          {filtered.length > 0 && (
            <div className={styles.pool}>
              {preview.map((tank) => (
                <LinkI18n
                  key={tank.id}
                  target="_blank"
                  locale={locale}
                  href={`/tanks/${tank.slug}`}
                  className={styles.tank}
                >
                  <LazyImage
                    alt={unwrap(tank.name!)}
                    src={tankIcon(tank.id)}
                    draggable={false}
                    className={styles.icon}
                  />
                </LinkI18n>
              ))}
            </div>
          )}

          <Text lowContrast>
            {literals(strings.playlist.pool_size, { count: filtered.length })}
          </Text>
        </div>

        <Button
          className={styles.generate}
          disabled={filtered.length === 0}
          onClick={generatePlaylist}
        >
          {strings.playlist.generate}
          <ChevronRightIcon />
        </Button>
      </div>
    </Section>
  );
}
