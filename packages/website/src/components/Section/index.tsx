import type { ComponentProps } from "react";
import { classNames } from "../../ui/classNames";
import styles from "./index.module.css";

export interface SectionProps extends ComponentProps<"section"> {
  overflow?: boolean;
  wide?: boolean;
}

export function Section({ className, overflow, wide, ...props }: SectionProps) {
  return (
    <section
      className={classNames(styles.section, className)}
      data-overflow={overflow || undefined}
      data-wide={wide || undefined}
      {...props}
    />
  );
}
