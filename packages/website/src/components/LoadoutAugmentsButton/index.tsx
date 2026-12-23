import type { CSSProperties } from "react";
import { classNames } from "../../ui/classNames";
import type { ButtonProps } from "../Button";
import { IconButton } from "../IconButton";
import {
  LoadoutAugmentsIcon,
  type LoadoutAugmentsIconProps,
} from "../LoadoutAugmentsIcon";
import styles from "./index.module.css";

interface LoadoutAugmentsButtonProps
  extends ButtonProps, LoadoutAugmentsIconProps {
  isInstalled: boolean;
  // Degrees the button is turned by, while its icon stays upright
  tilt?: number;
}

export function LoadoutAugmentsButton({
  className,
  icon,
  isCommon,
  isInstalled,
  tilt = 0,
  style,
  ...props
}: LoadoutAugmentsButtonProps) {
  return (
    <IconButton
      className={classNames(styles.button, className)}
      style={{ ...style, "--tilt": `${tilt}deg` } as CSSProperties}
      variant={isInstalled ? "solid" : "soft"}
      highContrast={isInstalled}
      color={isInstalled ? undefined : "gray"}
      {...props}
    >
      <LoadoutAugmentsIcon
        className={styles.icon}
        icon={icon}
        isCommon={isCommon}
      />
    </IconButton>
  );
}
