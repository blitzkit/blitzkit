import { alias } from "@blitzkit/core";
import { LightningBoltIcon, StarFilledIcon } from "@radix-ui/react-icons";
import { LazyImage } from "../LazyImage";
import styles from "./index.module.css";

export interface LoadoutAugmentsIconProps {
  icon?: string;
  isCommon: boolean;
}

export function LoadoutAugmentsIcon({
  icon,
  isCommon,
}: LoadoutAugmentsIconProps) {
  if (icon !== undefined) {
    return (
      <LazyImage
        className={styles.icon}
        src={alias("api", `icons/augments/${icon}.webp`)}
      />
    );
  }

  const Icon = isCommon ? StarFilledIcon : LightningBoltIcon;

  return <Icon className={styles.icon} />;
}
