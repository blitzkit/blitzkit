import type { ComponentProps } from "react";
import { classNames } from "../../ui/classNames";
import {
  textVariantAttributes,
  type TextVariantProps,
} from "../../ui/textVariant";
import styles from "./index.module.css";

export interface CodeProps
  extends
    Omit<ComponentProps<"code">, keyof TextVariantProps>,
    TextVariantProps {}

export function Code({
  className,
  weight,
  lowContrast,
  size,
  align,
  color,
  ...props
}: CodeProps) {
  return (
    <code
      className={classNames(styles.code, className)}
      {...textVariantAttributes({ weight, lowContrast, size, align, color })}
      {...props}
    />
  );
}
