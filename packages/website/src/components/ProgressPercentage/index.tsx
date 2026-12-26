import type { ComponentProps, CSSProperties } from "react";
import { classNames } from "../../ui/classNames";
import { Progress } from "../Progress";
import { Text } from "../Text";
import styles from "./index.module.css";

interface ProgressPercentageProps extends ComponentProps<"div"> {
  value: number;
}

export function ProgressPercentage({
  value,
  className,
  ...props
}: ProgressPercentageProps) {
  return (
    <div
      {...props}
      className={classNames(styles["progress-percentage"], className)}
    >
      <Progress value={value} />
      <Text
        className={styles.percentage}
        size="minor"
        lowContrast
        style={{ "--progress-percentage": Math.round(value) } as CSSProperties}
      />
    </div>
  );
}
