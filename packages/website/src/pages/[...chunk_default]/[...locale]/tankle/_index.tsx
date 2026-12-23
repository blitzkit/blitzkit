import { createPortal } from "react-dom";
import { Tankle } from "../../../../components/Tankle";
import { TankleStats } from "../../../../components/TankleStats";
import { randomTankleTank } from "../../../../core/blitzkit/tankle";
import { withErrorWrapper } from "../../../../hocs/withErrorWrapper";
import { withLocale } from "../../../../hocs/withLocale";
import { Tankle as TankleStore } from "../../../../stores/tankle";
import type { MaybeSkeletonComponentProps } from "../../../../types/maybeSkeletonComponentProps";
import styles from "./_index.module.css";

export const Page = withLocale(
  withErrorWrapper(({ skeleton }: MaybeSkeletonComponentProps) => {
    TankleStore.useInitialization(randomTankleTank, import.meta.env.SSR);

    // The banner is rendered by Astro, so its stats slot is filled from here
    const bannerStats = import.meta.env.SSR
      ? null
      : document.getElementById("tankle-banner-stats")!;

    return (
      <div className={styles.content}>
        {!skeleton && <Tankle />}
        {!skeleton && bannerStats && createPortal(<TankleStats />, bannerStats)}
      </div>
    );
  }),
);
