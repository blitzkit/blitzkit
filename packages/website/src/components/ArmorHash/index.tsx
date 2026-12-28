import styles from "./index.module.css";

interface ArmorHashProps {
  vignette?: boolean;
}

export function ArmorHash({ vignette = false }: ArmorHashProps) {
  return <div className={styles.texture} data-vignette={vignette} />;
}
