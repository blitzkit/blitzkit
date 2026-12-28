import { MapGameMode } from "@blitzkit/core";
import { useThree } from "@react-three/fiber";
import { useLayoutEffect } from "react";
import { Box3, Vector3, type Object3D } from "three";
import { MAP_MAX_CAMERA_R_SCALE } from "../config/mapCamera";
import { createGroundSampler } from "../core/maps/collision";
import type { MapSceneExtras } from "../core/maps/extras";
import { flagOrbit } from "../core/maps/flagOrbit";
import { mapLighting } from "../core/maps/lighting";
import { minimapFrame } from "../core/maps/minimapFrame";
import { overviewOrbit } from "../core/maps/overviewOrbit";
import type { OrbitRig } from "../core/three/orbitRig";
import { Maps } from "../stores/maps";

export function useMapOverview(map: Object3D) {
  const rig = useThree((state) => state.controls) as OrbitRig | null;

  useLayoutEffect(() => {
    const info = map.userData as MapSceneExtras;
    const { extent } = mapLighting(info);

    const frame = minimapFrame(
      info.playableBounds ?? [-extent, -extent, extent, extent],
    );

    Maps.mutate((draft) => {
      draft.boardFrame = frame;
      draft.bases = info.bases!;
      draft.spawns = info.spawns!;
    });
  }, [map]);

  useLayoutEffect(() => {
    const groundAt = createGroundSampler(map);
    const { mapBounds, bases } = map.userData as MapSceneExtras;
    const encounter = bases!.find(({ mode }) => mode === MapGameMode.Encounter);

    if (rig === null || groundAt === null || mapBounds === undefined) return;

    const [minX, minY, minZ, maxX, maxY, maxZ] = mapBounds;
    // The map's y axis points along the scene's negative z
    const min = new Vector3(minX, minZ, -maxY);
    const max = new Vector3(maxX, maxZ, -minY);
    const bounds = new Box3(min, max);
    const center = bounds.getCenter(new Vector3());
    const ground = groundAt(center.x, center.z);

    rig.ground = groundAt;
    rig.home = overviewOrbit(bounds, ground);

    if (encounter !== undefined) {
      const [flagX, flagY] = encounter.position;
      const flag = new Vector3(flagX, groundAt(flagX, -flagY), -flagY);

      rig.home = flagOrbit(flag, center);
    }

    rig.maxR = Math.max(maxX - minX, maxY - minY) * MAP_MAX_CAMERA_R_SCALE;

    rig.reset();
    rig.snap();

    return () => {
      rig.ground = null;
    };
  }, [map, rig]);
}
