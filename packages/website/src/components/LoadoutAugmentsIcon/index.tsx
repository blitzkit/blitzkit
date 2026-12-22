import { alias } from "@blitzkit/core";
import { LightningBoltIcon, StarFilledIcon } from "@radix-ui/react-icons";
import { classNames } from "../../ui/classNames";
import { LazyImage } from "../LazyImage";
import styles from "./index.module.css";

export interface LoadoutAugmentsIconProps {
  className?: string;
  icon?: string;
  isCommon: boolean;
}

export function LoadoutAugmentsIcon({
  className,
  icon,
  isCommon,
}: LoadoutAugmentsIconProps) {
  if (icon !== undefined) {
    return (
      <LazyImage
        className={classNames(styles.icon, className)}
        src={alias("api", `icons/augments/${icon}.webp`)}
      />
    );
  }

  const Icon = isCommon ? StarFilledIcon : LightningBoltIcon;

  return <Icon className={classNames(styles.icon, className)} />;
}
