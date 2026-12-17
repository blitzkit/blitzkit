import type { CSSProperties } from "react";
import styles from "./index.module.css";

const LEAVES = 8;
const leaves = Array.from({ length: LEAVES }, (_, index) => index);

export function Spinner() {
  return (
    <span
      className={styles.spinner}
      style={{ "--leaves": LEAVES } as CSSProperties}
    >
      {leaves.map((index) => (
        <span
          key={index}
          className={styles.leaf}
          style={{ "--leaf": index } as CSSProperties}
        />
      ))}
    </span>
  );
}
