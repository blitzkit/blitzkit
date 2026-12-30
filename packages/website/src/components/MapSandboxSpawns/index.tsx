import { Html } from "@react-three/drei";
import { MAP_BOARD_LENGTH } from "../../config/mapCamera";
import { MAP_SPAWN_ICON_OFFSET } from "../../config/mapSpawns";
import { Maps } from "../../stores/maps";
import { MapSandboxSpawnMarker } from "../MapSandboxSpawnMarker";

// The tanks are part of the map's model
export function MapSandboxSpawns() {
  const spawns = Maps.use((state) => state.spawns);
  const frame = Maps.use((state) => state.boardFrame);

  return spawns.map((spawn, index) => (
    <group key={index} position={spawn.position as [number, number, number]}>
      <Html
        position={MAP_SPAWN_ICON_OFFSET as [number, number, number]}
        zIndexRange={[0, 0]}
        style={{ pointerEvents: "none" }}
      >
        <MapSandboxSpawnMarker
          spawn={spawn}
          frame={frame}
          frameLength={MAP_BOARD_LENGTH}
        />
      </Html>
    </group>
  ));
}
