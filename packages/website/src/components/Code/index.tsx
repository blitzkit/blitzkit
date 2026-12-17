import type { ComponentProps } from "react";
import {
  backgroundVariantAttributes,
  type BackgroundVariant,
} from "../../ui/backgroundVariant";
import { classNames } from "../../ui/classNames";
import type { Color } from "../../ui/color";
import {
  textVariantAttributes,
  type TextVariantProps,
} from "../../ui/textVariant";
import styles from "./index.module.css";

export interface CodeProps
  extends
    Omit<ComponentProps<"code">, keyof TextVariantProps>,
    Omit<TextVariantProps, "color"> {
  color?: Color;
  variant?: BackgroundVariant;
}

export function Code({
  className,
  weight,
  lowContrast,
  size,
  align,
  color = "gray",
  prettyWrap,
  relaxed,
  variant,
  ...props
}: CodeProps) {
  return (
    <code
      className={classNames(styles.code, className)}
      {...textVariantAttributes({
        weight,
        lowContrast,
        size,
        align,
        color,
        prettyWrap,
        relaxed,
      })}
      {...backgroundVariantAttributes({ variant, color })}
      {...props}
    />
  );
}
