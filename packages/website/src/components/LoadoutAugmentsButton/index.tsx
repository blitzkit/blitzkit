import { classNames } from "../../ui/classNames";
import type { ButtonProps } from "../Button";
import { IconButton } from "../IconButton";
import {
  LoadoutAugmentsIcon,
  type LoadoutAugmentsIconProps,
} from "../LoadoutAugmentsIcon";
import styles from "./index.module.css";

interface LoadoutAugmentsButtonProps
  extends ButtonProps, LoadoutAugmentsIconProps {}

export function LoadoutAugmentsButton({
  className,
  icon,
  isCommon,
  isInstalled,
  ...props
}: LoadoutAugmentsButtonProps) {
  return (
    <IconButton
      className={classNames(styles.button, className)}
      color="gray"
      data-installed={isInstalled}
      {...props}
    >
      <div className={styles.icon}>
        <LoadoutAugmentsIcon
          icon={icon}
          isCommon={isCommon}
          isInstalled={isInstalled}
        />
      </div>
    </IconButton>
  );
}
