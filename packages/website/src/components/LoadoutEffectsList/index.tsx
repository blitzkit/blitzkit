import type { ReactNode } from "react";
import styles from "./index.module.css";

interface LoadoutEffectsListProps {
  children: ReactNode;
}

export function LoadoutEffectsList({ children }: LoadoutEffectsListProps) {
  return <div className={styles.effects}>{children}</div>;
}
