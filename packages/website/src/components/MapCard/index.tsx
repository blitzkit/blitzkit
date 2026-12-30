import { alias } from "@blitzkit/core";
import type { MapDefinition } from "@blitzkit/protos";
import { useLocale } from "../../hooks/useLocale";
import { useUnwrapper } from "../../hooks/useUnwrapper";
import { LazyImage } from "../LazyImage";
import { LinkI18nWrapper } from "../LinkI18nWrapper";
import { Text } from "../Text";
import styles from "./index.module.css";

interface MapCardProps {
  map: MapDefinition;
}

export function MapCard({ map }: MapCardProps) {
  const unwrap = useUnwrapper();
  const locale = useLocale();

  const name = unwrap(map.name!);
  const banner = alias("api", `maps/${map.id}/icons/banner.webp`);

  return (
    <LinkI18nWrapper locale={locale} href={`/maps/${map.slug}`}>
      <div
        className={styles.card}
        style={{ backgroundImage: `url(${banner})` }}
      >
        <LazyImage
          className={styles.image}
          alt={name}
          src={banner}
          draggable={false}
        />

        <div className={styles.content}>
          <Text className={styles.name} align="center">
            {name}
          </Text>
        </div>
      </div>
    </LinkI18nWrapper>
  );
}
