import { PerformanceMonitor } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useCallback, useRef } from "react";
import type { Object3D } from "three";
import {
  MAP_MAX_PIXEL_RATIO,
  MAP_MIN_PIXEL_RATIO,
  MAP_PIXEL_RATIO_STEP,
  MAP_QUALITY_BOUNDS,
} from "../../config/maps";

interface MapSandboxQualityProps {
  ratio: number;
  onRatioChange: (ratio: number) => void;
}

// The scene is bound by how many pixels it fills, so a slow GPU gets fewer of
// them until it holds its frame rate. Once the resolution is as low as it
// goes, the grass, the next costliest thing, is dropped too, and it returns
// before the resolution does. The ratio lives in the parent, which hands it
// to the canvas, since the canvas resets any resolution set from inside it.
export function MapSandboxQuality({
  ratio,
  onRatioChange,
}: MapSandboxQualityProps) {
  const scene = useThree((state) => state.scene);
  const current = useRef(ratio);
  const grassHidden = useRef(false);

  current.current = ratio;

  const setGrass = useCallback(
    (visible: boolean) => {
      scene.traverse((object: Object3D) => {
        if (object.userData.grass) object.visible = visible;
      });
      grassHidden.current = !visible;
    },
    [scene],
  );

  const decline = useCallback(() => {
    if (current.current > MAP_MIN_PIXEL_RATIO) {
      onRatioChange(
        Math.max(MAP_MIN_PIXEL_RATIO, current.current - MAP_PIXEL_RATIO_STEP),
      );
    } else if (!grassHidden.current) {
      setGrass(false);
    }
  }, [onRatioChange, setGrass]);

  const incline = useCallback(() => {
    if (grassHidden.current) {
      setGrass(true);
    } else if (current.current < MAP_MAX_PIXEL_RATIO) {
      onRatioChange(
        Math.min(MAP_MAX_PIXEL_RATIO, current.current + MAP_PIXEL_RATIO_STEP),
      );
    }
  }, [onRatioChange, setGrass]);

  return (
    <PerformanceMonitor
      bounds={() => MAP_QUALITY_BOUNDS}
      onDecline={decline}
      onIncline={incline}
    />
  );
}
