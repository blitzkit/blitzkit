import type { ComponentProps } from "react";
import {
  backgroundVariantAttributes,
  type BackgroundVariant,
} from "../../ui/backgroundVariant";
import { classNames } from "../../ui/classNames";
import type { Color } from "../../ui/color";
import styles from "./index.module.css";

export interface CodeBlockProps extends ComponentProps<"code"> {
  color?: Color;
  variant?: BackgroundVariant;
  highContrast?: boolean;
}

export function CodeBlock({
  className,
  color = "gray",
  variant = "ghost",
  highContrast,
  ...props
}: CodeBlockProps) {
  return (
    <code
      className={classNames(styles["code-block"], className)}
      {...backgroundVariantAttributes({ variant, color, highContrast })}
      {...props}
    />
  );
}
