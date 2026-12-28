import { PerformanceMonitor } from "@react-three/drei";
import { useCallback, useEffect } from "react";
import { MAP_GRAPHICS } from "../../config/mapGraphics";
import {
  MAP_MIN_PIXEL_RATIO,
  MAP_PIXEL_RATIO_STEP,
  MAP_QUALITY_BOUNDS,
} from "../../config/maps";
import { MapsPersistent } from "../../stores/mapsPersistent";

interface MapSandboxQualityProps {
  ratio: number;
  onRatioChange: (ratio: number) => void;
  grass: boolean;
  onGrassChange: (grass: boolean) => void;
}

// The scene is bound by how many pixels it fills, so a slow GPU gets fewer of
// them until it holds its frame rate. Once the resolution is as low as it
// goes, the grass, the next costliest thing, is dropped too, and it returns
// before the resolution does. The ratio lives in the parent, which hands it
// to the canvas, since the canvas resets any resolution set from inside it.
export function MapSandboxQuality({
  ratio,
  onRatioChange,
  grass,
  onGrassChange,
}: MapSandboxQualityProps) {
  const graphics = MapsPersistent.use((state) => state.graphics);
  const config = MAP_GRAPHICS[graphics];

  // A newly picked fidelity starts at its best
  useEffect(() => {
    onRatioChange(config.maxPixelRatio);
    onGrassChange(true);
  }, [config.maxPixelRatio, onRatioChange, onGrassChange]);

  const decline = useCallback(() => {
    if (ratio > MAP_MIN_PIXEL_RATIO) {
      onRatioChange(
        Math.max(MAP_MIN_PIXEL_RATIO, ratio - MAP_PIXEL_RATIO_STEP),
      );
    } else {
      onGrassChange(false);
    }
  }, [ratio, onRatioChange, onGrassChange]);

  const incline = useCallback(() => {
    if (!grass) {
      onGrassChange(true);
    } else if (ratio < config.maxPixelRatio) {
      onRatioChange(
        Math.min(config.maxPixelRatio, ratio + MAP_PIXEL_RATIO_STEP),
      );
    }
  }, [ratio, grass, config.maxPixelRatio, onRatioChange, onGrassChange]);

  return (
    <PerformanceMonitor
      bounds={() => MAP_QUALITY_BOUNDS}
      onDecline={decline}
      onIncline={incline}
    />
  );
}
