import { Html } from "@react-three/drei";
import { Suspense } from "react";
import type { Object3D } from "three";
import { MapBaseOwner } from "../../types/mapBaseOwner";
import type { MapSceneExtras } from "../../core/maps/extras";
import { useBaseSurface } from "../../hooks/useBaseSurface";
import { Maps } from "../../stores/maps";
import { MapSandboxBaseCircle } from "../MapSandboxBaseCircle";
import { MapSandboxBaseIcon } from "../MapSandboxBaseIcon";
import styles from "./index.module.css";

interface MapSandboxBasesProps {
  map: Object3D;
}

// The flags are part of the map's model
export function MapSandboxBases({ map }: MapSandboxBasesProps) {
  const surface = useBaseSurface(map);
  const mode = Maps.use((state) => state.mode);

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
          <MapSandboxBaseIcon
            className={styles.icon}
            mode={base.mode}
            index={base.index}
          />
        </Html>
      </group>
    ));
}
