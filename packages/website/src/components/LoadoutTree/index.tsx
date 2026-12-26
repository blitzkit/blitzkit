import type { ComponentProps, CSSProperties } from "react";
import { classNames } from "../../ui/classNames";
import styles from "./index.module.css";

interface LoadoutTreeProps extends ComponentProps<"div"> {
  depths: number;
  siblings: number;
}

export function LoadoutTree({
  className,
  style,
  depths,
  siblings,
  ...props
}: LoadoutTreeProps) {
  return (
    <div
      className={classNames(styles.tree, className)}
      style={
        {
          ...style,

          "--depths": depths,
          "--siblings": siblings,
        } as CSSProperties
      }
      {...props}
    />
  );
}
