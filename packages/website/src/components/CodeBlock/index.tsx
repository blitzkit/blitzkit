import { classNames } from "../../ui/classNames";
import type { Color } from "../../ui/color";
import {
  backgroundVariantAttributes,
  type BackgroundVariant,
} from "../../ui/backgroundVariant";
import { Text, type TextProps } from "../Text";
import styles from "./index.module.css";

export interface CodeBlockProps extends TextProps {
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
    <Text
      className={classNames(styles["code-block"], className)}
      color={color}
      {...backgroundVariantAttributes({ variant, color, highContrast })}
      {...props}
    />
  );
}
