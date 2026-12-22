import type { ReactNode } from "react";
import { Text } from "../Text";
import styles from "./index.module.css";

interface LoadoutDetailsProps {
  title?: string;
  description?: string;
  children?: ReactNode;
}

export function LoadoutDetails({
  title,
  description,
  children,
}: LoadoutDetailsProps) {
  return (
    <div className={styles.details}>
      <div className={styles.header}>
        {title !== undefined && <Text weight="bold">{title}</Text>}
        {description !== undefined && (
          <Text lowContrast data-tooltip-fixed-width>
            {description}
          </Text>
        )}
      </div>

      {children}
    </div>
  );
}
