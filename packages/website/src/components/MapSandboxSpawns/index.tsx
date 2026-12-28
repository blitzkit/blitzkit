import { Html } from "@react-three/drei";
import { MAP_SPAWN_ICON_OFFSET } from "../../config/mapSpawns";
import { Maps } from "../../stores/maps";
import { MapSandboxSpawnIcon } from "../MapSandboxSpawnIcon";
import styles from "./index.module.css";

// The tanks are part of the map's model
export function MapSandboxSpawns() {
  const spawns = Maps.use((state) => state.spawns);

  return spawns.map((spawn, index) => (
    <group key={index} position={spawn.position as [number, number, number]}>
      <Html
        position={MAP_SPAWN_ICON_OFFSET as [number, number, number]}
        zIndexRange={[0, 0]}
        style={{ pointerEvents: "none" }}
      >
        <MapSandboxSpawnIcon className={styles.icon} spawn={spawn} />
      </Html>
    </group>
  ));
}
