import type { ComponentProps } from "react";
import { classNames } from "../../ui/classNames";
import { PanelVariant, type PanelVariantProps } from "../../ui/panelVariant";
import styles from "./index.module.css";

type CardProps = ComponentProps<"div"> & PanelVariantProps;

export function Card({
  variant = PanelVariant.Solid,
  className,
  ...props
}: CardProps) {
  return (
    <div
      className={classNames(styles.card, className)}
      data-variant={variant}
      {...props}
    />
  );
}
