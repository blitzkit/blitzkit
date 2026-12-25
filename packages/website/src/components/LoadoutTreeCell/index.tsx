import type { ComponentProps } from "react";
import { classNames } from "../../ui/classNames";
import styles from "./index.module.css";

interface LoadoutTreeCellProps extends ComponentProps<"div"> {
  depth: number;
  sibling: number;
}

export function LoadoutTreeCell({
  className,
  style,
  depth,
  sibling,
  ...props
}: LoadoutTreeCellProps) {
  return (
    <div
      className={classNames(styles.cell, className)}
      style={{
        ...style,

        gridRow: depth,
        gridColumn: sibling,
      }}
      {...props}
    />
  );
}
