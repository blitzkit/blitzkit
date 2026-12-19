import type { TankopediaHighlightMode } from "../../stores/tankopediaPersistent/constants";
import styles from "./index.module.css";

interface TankopediaHighlightModeSwatchProps {
  mode: TankopediaHighlightMode;
  inverted: boolean;
}

export function TankopediaHighlightModeSwatch({
  mode,
  inverted,
}: TankopediaHighlightModeSwatchProps) {
  return (
    <svg className={styles.swatch} data-mode={mode} data-inverted={inverted} />
  );
}
