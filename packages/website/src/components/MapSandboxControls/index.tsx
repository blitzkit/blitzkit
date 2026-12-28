import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, type RefObject } from "react";
import { Box3, Vector3, type PerspectiveCamera } from "three";
import {
  MAP_MAX_CAMERA_R_SCALE,
  MAP_MIN_CAMERA_R,
} from "../../config/mapCamera";
import { DEFAULT_MAP_EXTENT } from "../../config/maps";
import { overviewOrbit } from "../../core/maps/overviewOrbit";
import type { MapViewFlight } from "../../core/maps/viewFlight";
import { MapViewPreset, viewPresetEvent } from "../../core/maps/viewPreset";
import { OrbitRig } from "../../core/three/orbitRig";
import { Maps } from "../../stores/maps";

// Stands in until the map has loaded
const DEFAULT_BOUNDS = new Box3(
  new Vector3(-DEFAULT_MAP_EXTENT, 0, -DEFAULT_MAP_EXTENT),
  new Vector3(DEFAULT_MAP_EXTENT, 0, DEFAULT_MAP_EXTENT),
);
const DEFAULT_MAX_R = 2 * DEFAULT_MAP_EXTENT * MAP_MAX_CAMERA_R_SCALE;

interface MapSandboxControlsProps {
  flight: MapViewFlight;
  board: RefObject<HTMLDivElement | null>;
}

export function MapSandboxControls({ flight, board }: MapSandboxControlsProps) {
  const camera = useThree((state) => state.camera as PerspectiveCamera);
  const canvas = useThree((state) => state.gl.domElement);
  const set = useThree((state) => state.set);

  const rig = useMemo(() => {
    const home = overviewOrbit(DEFAULT_BOUNDS, 0);

    return new OrbitRig(camera, home, MAP_MIN_CAMERA_R, DEFAULT_MAX_R);
  }, [camera]);

  useFrame((_, delta) => {
    rig.update(delta);

    if (flight.update(Maps.state.view, delta)) {
      flight.place(
        camera,
        rig.displayed,
        rig.home.center.y,
        canvas.getBoundingClientRect(),
        board.current!.getBoundingClientRect(),
      );
    }

    if (flight.stage !== Maps.state.viewStage) {
      Maps.mutate((draft) => {
        draft.viewStage = flight.stage;
      });
    }
  });

  useEffect(() => {
    set({ controls: rig });

    return () => set({ controls: null });
  }, [rig, set]);

  useEffect(() => {
    const disconnect = rig.connect(canvas, { rotatable: true, zoomable: true });

    return disconnect;
  }, [rig, canvas]);

  useEffect(() => {
    function disturb() {
      Maps.mutate((draft) => {
        draft.disturbed = true;
      });
    }

    function handleViewPreset(preset: MapViewPreset) {
      disturb();

      switch (preset) {
        case MapViewPreset.Reset:
          rig.reset();
          break;

        case MapViewPreset.TopDown:
          rig.turnTo(0, rig.orbit.angles.theta);
          break;
      }
    }

    viewPresetEvent.on(handleViewPreset);
    canvas.addEventListener("pointerdown", disturb);
    canvas.addEventListener("wheel", disturb);

    return () => {
      viewPresetEvent.off(handleViewPreset);
      canvas.removeEventListener("pointerdown", disturb);
      canvas.removeEventListener("wheel", disturb);
    };
  }, [rig, canvas]);

  return null;
}
