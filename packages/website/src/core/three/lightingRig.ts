import { times } from "lodash-es";
import { lerp } from "three/src/math/MathUtils.js";
import {
  SPOT_LIGHT_COUNT,
  SPOT_LIGHT_DISTANCE,
  SPOT_LIGHT_HEIGHT_FIRST,
  SPOT_LIGHT_HEIGHT_LAST,
  SPOT_LIGHT_INTENSITY_FIRST,
  SPOT_LIGHT_INTENSITY_LAST,
  SPOT_LIGHT_THETA_OFFSET,
} from "../../config/lighting";

export interface SpotLightSetup {
  position: readonly [number, number, number];
  intensity: number;
}

export const SPOT_LIGHTS = times(SPOT_LIGHT_COUNT, (index) => {
  const x = index / (SPOT_LIGHT_COUNT - 1);
  const theta =
    2 * Math.PI * (index / SPOT_LIGHT_COUNT) + SPOT_LIGHT_THETA_OFFSET;
  const position = [
    -SPOT_LIGHT_DISTANCE * Math.sin(theta),
    lerp(SPOT_LIGHT_HEIGHT_FIRST, SPOT_LIGHT_HEIGHT_LAST, x),
    SPOT_LIGHT_DISTANCE * Math.cos(theta),
  ] as const;
  const intensity = lerp(
    SPOT_LIGHT_INTENSITY_FIRST,
    SPOT_LIGHT_INTENSITY_LAST,
    x,
  );

  return { position, intensity } satisfies SpotLightSetup;
});
