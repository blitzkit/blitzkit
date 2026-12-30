import { Html } from "@react-three/drei";
import { Suspense } from "react";
import type { Object3D } from "three";
import { MapBaseOwner } from "../../types/mapBaseOwner";
import type { MapSceneExtras } from "../../core/maps/extras";
import { MAP_BOARD_LENGTH } from "../../config/mapCamera";
import { Maps } from "../../stores/maps";
import type { BaseSurface } from "../../types/baseSurface";
import { MapSandboxBaseCircle } from "../MapSandboxBaseCircle";
import { MapSandboxBaseMarker } from "../MapSandboxBaseMarker";

interface MapSandboxBasesProps {
  map: Object3D;
  surface: BaseSurface | null;
}

// The flags are part of the map's model
export function MapSandboxBases({ map, surface }: MapSandboxBasesProps) {
  const mode = Maps.use((state) => state.mode);
  const frame = Maps.use((state) => state.boardFrame);

  const info = map.userData as MapSceneExtras;

  return info
    .bases!.filter((base) => base.mode === mode)
    .map((base) => (
      <group
        key={`${base.mode}-${base.index}`}
        position={base.position as [number, number, number]}
      >
        {surface !== null && (
          <Suspense fallback={null}>
            <MapSandboxBaseCircle
              base={base}
              owner={MapBaseOwner.Neutral}
              surface={surface}
              fog={info.fog ?? null}
            />
          </Suspense>
        )}

        <Html
          position={base.iconOffset as [number, number, number]}
          zIndexRange={[0, 0]}
          style={{ pointerEvents: "none" }}
        >
          <MapSandboxBaseMarker
            base={base}
            frame={frame}
            frameLength={MAP_BOARD_LENGTH}
          />
        </Html>
      </group>
    ));
}
