import { normalizeAngleRad } from "@blitzkit/core";
import type { PitchLimits, YawLimits } from "@blitzkit/protos";
import { clamp } from "lodash-es";
import { degToRad, radToDeg } from "three/src/math/MathUtils.js";

// The game's default is 0.4 rad
export const DEFAULT_PITCH_TRANSITION = radToDeg(0.4);

export function applyPitchYawLimits(
  pitch: number, // rad
  yaw: number, // rad
  pitchLimits: PitchLimits, // deg
  yawLimits?: YawLimits, // deg
  verticalStabilizer = false,
  downVerticalStabilizer = false,
) {
  let newPitch = pitch;
  let newYaw = yaw;

  if (yawLimits) {
    newYaw = normalizeAngleRad(
      clamp(newYaw, -degToRad(yawLimits.max), -degToRad(yawLimits.min)),
    );
  }

  const depressionBuff =
    verticalStabilizer || downVerticalStabilizer ? degToRad(3) : 0;
  const elevationBuff = verticalStabilizer ? degToRad(4) : 0;
  const basicLowerPitch = -degToRad(pitchLimits.max) - depressionBuff;
  const basicUpperPitch = -degToRad(pitchLimits.min) + elevationBuff;
  let lowerPitch = basicLowerPitch;
  let upperPitch = basicUpperPitch;
  const transition = degToRad(
    pitchLimits.transition || DEFAULT_PITCH_TRANSITION,
  );

  // like GunRotatorUtils::CalcPitchLimits: a sector's range reaches that far
  // to each side, it ramps into the stabilized basic limits over the
  // transition, the stabilizers raise its elevation but not its depression,
  // and the front sector wins over the back one
  if (pitchLimits.back) {
    const range = degToRad(pitchLimits.back.range);
    const yawRotatedAbs = Math.abs(normalizeAngleRad(newYaw - Math.PI));
    const sectorLowerPitch = -degToRad(pitchLimits.back.max);
    const sectorUpperPitch = -degToRad(pitchLimits.back.min) + elevationBuff;

    if (yawRotatedAbs <= range + transition) {
      if (yawRotatedAbs <= range) {
        // inside range
        lowerPitch = sectorLowerPitch;
        upperPitch = sectorUpperPitch;
      } else {
        // inside transition
        const transitionProgress = (yawRotatedAbs - range) / transition;

        lowerPitch =
          (1 - transitionProgress) * sectorLowerPitch +
          transitionProgress * basicLowerPitch;
        upperPitch =
          (1 - transitionProgress) * sectorUpperPitch +
          transitionProgress * basicUpperPitch;
      }
    }
  }

  if (pitchLimits.front) {
    const range = degToRad(pitchLimits.front.range);
    const yawAbs = Math.abs(normalizeAngleRad(newYaw));
    const sectorLowerPitch = -degToRad(pitchLimits.front.max);
    const sectorUpperPitch = -degToRad(pitchLimits.front.min) + elevationBuff;

    if (yawAbs <= range + transition) {
      if (yawAbs <= range) {
        // inside range
        lowerPitch = sectorLowerPitch;
        upperPitch = sectorUpperPitch;
      } else {
        // inside transition
        const transitionProgress = (yawAbs - range) / transition;

        lowerPitch =
          (1 - transitionProgress) * sectorLowerPitch +
          transitionProgress * basicLowerPitch;
        upperPitch =
          (1 - transitionProgress) * sectorUpperPitch +
          transitionProgress * basicUpperPitch;
      }
    }
  }

  newPitch = clamp(newPitch, lowerPitch, upperPitch);

  return [newPitch, normalizeAngleRad(newYaw)] as const;
}
