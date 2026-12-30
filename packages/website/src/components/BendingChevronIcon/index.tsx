import type { ComponentProps } from "react";
import { classNames } from "../../ui/classNames";
import styles from "./index.module.css";

// Points up, or down when a parent sets --chevron-direction to -1
export function BendingChevronIcon({
  className,
  ...props
}: ComponentProps<"svg">) {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 15 15"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
      className={classNames(styles.chevron, className)}
    >
      <g transform="translate(5.5 7.5)">
        <path
          className={styles.arm}
          data-side="left"
          d="M-2 0H2"
          vectorEffect="non-scaling-stroke"
        />
      </g>

      <g transform="translate(9.5 7.5)">
        <path
          className={styles.arm}
          data-side="right"
          d="M-2 0H2"
          vectorEffect="non-scaling-stroke"
        />
      </g>
    </svg>
  );
}
