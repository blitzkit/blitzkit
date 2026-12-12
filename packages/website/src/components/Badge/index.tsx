import type { ComponentProps } from "react";
import { classNames } from "../../ui/classNames";
import type { Color } from "../../ui/color";
import {
  backgroundVariantAttributes,
  type BackgroundVariant,
} from "../../ui/backgroundVariant";
import styles from "./index.module.css";

export interface BadgeProps extends ComponentProps<"span"> {
  color?: Color;
  variant?: BackgroundVariant;
  size?: "minor" | "regular";
  highContrast?: boolean;
}

export function Badge({
  className,
  color,
  variant = "soft",
  size = "minor",
  highContrast,
  ...props
}: BadgeProps) {
  return (
    <span
      className={classNames(styles.badge, className)}
      {...backgroundVariantAttributes({ variant, color, highContrast })}
      data-size={size}
      {...props}
    />
  );
}
