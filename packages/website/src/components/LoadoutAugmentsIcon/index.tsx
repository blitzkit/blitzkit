import { alias } from "@blitzkit/core";
import { LightningBoltIcon, StarFilledIcon } from "@radix-ui/react-icons";
import { LazyImage } from "../LazyImage";
import styles from "./index.module.css";

export interface LoadoutAugmentsIconProps {
  icon?: string;
  isCommon: boolean;
  isInstalled: boolean;
}

export function LoadoutAugmentsIcon({
  icon,
  isCommon,
  isInstalled,
}: LoadoutAugmentsIconProps) {
  if (icon !== undefined) {
    return (
      <LazyImage
        className={styles.icon}
        data-installed={isInstalled}
        src={alias("api", `icons/augments/${icon}.webp`)}
      />
    );
  }

  const Icon = isCommon ? StarFilledIcon : LightningBoltIcon;

  return <Icon className={styles.icon} data-installed={isInstalled} />;
}
