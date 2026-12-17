import { useIntersection } from "../../hooks/useIntersection";
import { classNames } from "../../ui/classNames";
import { InlineSkeleton } from "../InlineSkeleton";
import { Skeleton } from "../Skeleton";
import styles from "./index.module.css";

interface TankCardSkeletonProps {
  compact?: boolean;
  onIntersection?: () => void;
  className?: string;
}

export function TankCardSkeleton({
  compact,
  onIntersection,
  className,
}: TankCardSkeletonProps) {
  const wrapper = useIntersection(onIntersection);

  return (
    <div
      ref={wrapper}
      className={classNames(styles.wrapper, className)}
      data-compact={compact}
    >
      <Skeleton className={styles["image-wrapper"]} />
      <InlineSkeleton className={styles.name} />
    </div>
  );
}
