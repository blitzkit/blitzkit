import type { ComponentProps, ReactNode } from "react";
import {
  backgroundVariantAttributes,
  type BackgroundVariant,
} from "../../ui/backgroundVariant";
import { classNames } from "../../ui/classNames";
import type { Color } from "../../ui/color";
import styles from "./index.module.css";

export interface CalloutProps extends ComponentProps<"div"> {
  icon?: ReactNode;
  color?: Color;
  variant?: BackgroundVariant;
  highContrast?: boolean;
}

export function Callout({
  icon,
  className,
  color,
  variant = "soft",
  highContrast,
  children,
  ...props
}: CalloutProps) {
  return (
    <div
      className={classNames(styles.callout, className)}
      {...backgroundVariantAttributes({ variant, color, highContrast })}
      {...props}
    >
      {icon !== undefined && <div className={styles.icon}>{icon}</div>}

      <p className={styles.text}>{children}</p>
    </div>
  );
}
