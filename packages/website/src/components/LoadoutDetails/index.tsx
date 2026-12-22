import type { ReactNode } from "react";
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
      {title !== undefined && <span className={styles.title}>{title}</span>}

      {description !== undefined && (
        <span className={styles.description}>{description}</span>
      )}

      {children}
    </div>
  );
}
