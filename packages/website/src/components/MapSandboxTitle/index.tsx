import { api } from "../../api/dynamic";
import { useUnwrapper } from "../../hooks/useUnwrapper";
import { Maps } from "../../stores/maps";
import styles from "./index.module.css";

const maps = await api.maps();

export function MapSandboxTitle() {
  const unwrap = useUnwrapper();

  const id = Maps.use((state) => state.id);
  const revealed = Maps.use((state) => state.revealed);

  return (
    <div className={styles.title} data-revealed={revealed}>
      <h1 className={styles.name}>{unwrap(maps.maps[id].name!)}</h1>
    </div>
  );
}
