import { alias } from "@blitzkit/core";
import { useProgress } from "@react-three/drei";
import { Maps } from "../../stores/maps";
import { Progress } from "../Progress";
import styles from "./index.module.css";

export function MapSandboxLoader() {
  const id = Maps.use((state) => state.id);
  const revealed = Maps.use((state) => state.revealed);

  const data = useProgress();

  return (
    <div className={styles.loader} data-visible={!revealed}>
      <img
        className={styles.icon}
        src={alias("api", `maps/${id}/icons/big.webp`)}
      />
      <Progress className={styles.progress} value={data.progress} />
    </div>
  );
}
