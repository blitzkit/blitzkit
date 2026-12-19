import type { ComponentProps } from "react";
import { classNames } from "../../ui/classNames";
import {
  textVariantAttributes,
  type TextVariantProps,
} from "../../ui/textVariant";
import styles from "./index.module.css";

export interface TextProps
  extends
    Omit<ComponentProps<"span">, keyof TextVariantProps>,
    TextVariantProps {}

export function Text({
  className,
  weight,
  lowContrast,
  size,
  align,
  color,
  prettyWrap,
  relaxed,
  ...props
}: TextProps) {
  return (
    <span
      className={classNames(styles.text, className)}
      {...textVariantAttributes({
        weight,
        lowContrast,
        size,
        align,
        color,
        prettyWrap,
        relaxed,
      })}
      {...props}
    />
  );
}
