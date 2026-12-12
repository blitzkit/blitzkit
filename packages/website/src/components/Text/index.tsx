import type { ComponentProps } from "react";
import { classNames } from "../../ui/classNames";
import type { ColorWithBW } from "../../ui/color";
import styles from "./index.module.css";

export interface TextProps extends ComponentProps<"span"> {
  weight?: "light" | "regular" | "medium" | "bold" | "black";
  lowContrast?: boolean;
  size?: "regular" | "minor" | "major";
  align?: "left" | "center" | "right";
  color?: ColorWithBW;
}

export function Text({
  lowContrast,
  className,
  size = "regular",
  weight,
  align,
  color = "gray",
  ...props
}: TextProps) {
  return (
    <span
      className={classNames(styles.text, className)}
      data-accent={color === "gray" ? undefined : color}
      data-low-contrast={lowContrast || undefined}
      data-size={size === "regular" ? undefined : size}
      data-weight={weight}
      data-align={align === "left" ? undefined : align}
      {...props}
    />
  );
}
