import { alias } from "@blitzkit/core";
import { api } from "../../api/dynamic";
import { useUnwrapper } from "../../hooks/useUnwrapper";
import { Maps, MapView } from "../../stores/maps";
import styles from "./index.module.css";

const maps = await api.maps();

export function MapSandboxMinimap() {
  const unwrap = useUnwrapper();

  const id = Maps.use((state) => state.id);
  const visible = Maps.use(
    (state) => state.revealed && state.view === MapView.Map,
  );

  return (
    <img
      className={styles.minimap}
      data-visible={visible}
      alt={unwrap(maps.maps[id].name!)}
      src={alias("api", `maps/${id}/icons/minimap.webp`)}
      draggable="false"
    />
  );
}
