import { Tankle } from "../../../../components/Tankle";
import { randomTankleTank } from "../../../../core/blitzkit/tankle";
import { withErrorWrapper } from "../../../../hocs/withErrorWrapper";
import { withLocale } from "../../../../hocs/withLocale";
import { Tankle as TankleStore } from "../../../../stores/tankle";
import type { MaybeSkeletonComponentProps } from "../../../../types/maybeSkeletonComponentProps";
import styles from "./_index.module.css";

export const Page = withLocale(
  withErrorWrapper(({ skeleton }: MaybeSkeletonComponentProps) => {
    TankleStore.useInitialization(randomTankleTank, import.meta.env.SSR);

    return <div className={styles.content}>{!skeleton && <Tankle />}</div>;
  }),
);
