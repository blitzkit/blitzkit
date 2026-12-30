import { createPortal } from "react-dom";
import { Tankdle } from "../../../../components/Tankdle";
import { TankdleStats } from "../../../../components/TankdleStats";
import { syncTankdleDay } from "../../../../core/blitzkit/syncTankdleDay";
import {
  dailyTankdleTank,
  tankdleDay,
} from "../../../../core/blitzkit/tankdle";
import { withErrorWrapper } from "../../../../hocs/withErrorWrapper";
import { withLocale } from "../../../../hocs/withLocale";
import { Tankdle as TankdleStore } from "../../../../stores/tankdle";
import type { MaybeSkeletonComponentProps } from "../../../../types/maybeSkeletonComponentProps";
import styles from "./_index.module.css";

export const Page = withLocale(
  withErrorWrapper(({ skeleton }: MaybeSkeletonComponentProps) => {
    TankdleStore.useInitialization(
      () => {
        const day = tankdleDay();

        return { day, tank: dailyTankdleTank(day) };
      },
      import.meta.env.SSR,
    );

    // a game saved on an earlier day is replaced before anything renders it
    if (!import.meta.env.SSR) syncTankdleDay();

    // The banner is rendered by Astro, so its stats slot is filled from here
    const bannerStats = import.meta.env.SSR
      ? null
      : document.getElementById("tankdle-banner-stats")!;

    return (
      <div className={styles.content}>
        {!skeleton && <Tankdle />}
        {!skeleton &&
          bannerStats &&
          createPortal(<TankdleStats />, bannerStats)}
      </div>
    );
  }),
);
