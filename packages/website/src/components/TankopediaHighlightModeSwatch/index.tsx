import type { CSSProperties } from "react";
import styles from "./index.module.css";

interface TankopediaHighlightModeSwatchProps {
  gradient: string[];
  inverted: boolean;
}

export function TankopediaHighlightModeSwatch({
  gradient,
  inverted,
}: TankopediaHighlightModeSwatchProps) {
  return (
    <svg
      className={styles.swatch}
      style={{ "--stops": gradient.join() } as CSSProperties}
      data-inverted={inverted}
    />
  );
}
