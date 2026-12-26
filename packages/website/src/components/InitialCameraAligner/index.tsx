import { useEffect } from "react";
import { INITIAL_GUN_PITCH, INITIAL_TURRET_YAW } from "../../config/tankPose";
import { applyPitchYawLimits } from "../../core/blitz/applyPitchYawLimits";
import {
  displayedModelTransformEvent,
  modelTransformEvent,
} from "../../core/blitzkit/modelTransform";
import { useDuelModels } from "../../hooks/useDuelModels";
import { DuelSide } from "../../types/duelSide";

export function InitialCameraAligner() {
  const { turret, gun } = useDuelModels(DuelSide.Protagonist);

  useEffect(() => {
    const [pitch, yaw] = applyPitchYawLimits(
      INITIAL_GUN_PITCH,
      INITIAL_TURRET_YAW,
      gun.pitch!,
      turret.yaw,
    );

    modelTransformEvent.dispatch({ pitch, yaw });
    displayedModelTransformEvent.dispatch({ pitch, yaw });
  }, []);

  return null;
}
