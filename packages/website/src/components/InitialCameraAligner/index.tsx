import { useEffect } from "react";
import { INITIAL_GUN_PITCH, INITIAL_TURRET_YAW } from "../../config/tankPose";
import { applyPitchYawLimits } from "../../core/blitz/applyPitchYawLimits";
import { modelTransformEvent } from "../../core/blitzkit/modelTransform";
import { useDuelModels } from "../../hooks/useDuelModels";
import { usePitchLimits } from "../../hooks/usePitchLimits";

export function InitialCameraAligner() {
  const { turret } = useDuelModels("protagonist");
  const pitchLimits = usePitchLimits("protagonist");

  useEffect(() => {
    const [pitch, yaw] = applyPitchYawLimits(
      INITIAL_GUN_PITCH,
      INITIAL_TURRET_YAW,
      pitchLimits,
      turret.yaw,
    );

    modelTransformEvent.dispatch({ pitch, yaw });
  }, []);

  return null;
}
