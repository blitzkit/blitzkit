import { alias } from "@blitzkit/core";
import { TankType, type TankDefinition } from "@blitzkit/protos";
import { uniq } from "lodash-es";
import { type ReactNode } from "react";
import { api } from "../../api/dynamic";
import { useLocale } from "../../hooks/useLocale";
import { useUnwrapper } from "../../hooks/useUnwrapper";
import { TankopediaPersistent } from "../../stores/tankopediaPersistent";
import type { MaybeSkeletonComponentProps } from "../../types/maybeSkeletonComponentProps";
import { ClassIcon } from "../ClassIcon";
import { LazyImage } from "../LazyImage";
import { LinkI18nWrapper } from "../LinkI18nWrapper";
import { TankCardSkeleton } from "../TankCardSkeleton";
import { Text, type TextProps } from "../Text";
import styles from "./index.module.css";

type TankCardProps = {
  tank: TankDefinition;
  onTankSelect?: (tank: TankDefinition) => void;
  discriminator?: ReactNode;
  noLink?: boolean;
  compact?: boolean;
};

const tankDefinitions = await api.tanks();

export const TankCard = (props: MaybeSkeletonComponentProps<TankCardProps>) => {
  if (props.skeleton) {
    return <TankCardSkeleton onIntersection={props.onIntersection} />;
  }

  const unwrap = useUnwrapper();
  const locale = useLocale();

  const provideLink = !props.noLink && props.onTankSelect === undefined;
  const name = unwrap(props.tank.name!);

  const color: TextProps["color"] =
    props.tank.type === TankType.TANK_TYPE_COLLECTOR
      ? "blue"
      : props.tank.type === TankType.TANK_TYPE_PREMIUM
        ? "amber"
        : "gray";

  const content = (
    <div
      className={styles.wrapper}
      data-compact={props.compact}
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "var(--space-3)",
      }}
      onClick={() => {
        // Linked tanks are recorded by the page they open
        if (props.onTankSelect === undefined) return;

        props.onTankSelect(props.tank);
        TankopediaPersistent.mutate((draft) => {
          draft.recentlyViewed = uniq([
            props.tank.id,
            ...draft.recentlyViewed,
          ]).filter((id) => id in tankDefinitions.tanks);
        });
      }}
    >
      <div
        className={styles["image-wrapper"]}
        style={{
          display: "flex",
          justifyContent: "flex-end",
          backgroundImage: `url(${alias(
            "api",
            `nations/${props.tank.nation}/flags/scratched.webp`,
          )})`,
        }}
      >
        <LazyImage
          className={styles.image}
          alt={name}
          src={alias("api", `tanks/${props.tank.id}/icons/big.webp`)}
        />
      </div>

      <Text className={styles.name} color={color}>
        <ClassIcon class={props.tank.class} className={styles.icon} />
        <span className={styles.text}>{name}</span>
      </Text>

      {props.discriminator && (
        <Text lowContrast align="center">
          <div className={styles.discriminator}>{props.discriminator}</div>
        </Text>
      )}
    </div>
  );

  if (provideLink) {
    return (
      <LinkI18nWrapper locale={locale} href={`/tanks/${props.tank.slug}`}>
        {content}
      </LinkI18nWrapper>
    );
  }

  return content;
};
