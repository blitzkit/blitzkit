import type { ReactNode } from "react";
import { LoadoutDetailsHeader } from "../LoadoutDetailsHeader";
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
      <LoadoutDetailsHeader title={title} description={description} />

      {children}
    </div>
  );
}
