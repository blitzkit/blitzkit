import {
  DataTexture,
  DataUtils,
  EquirectangularReflectionMapping,
  HalfFloatType,
  LinearFilter,
  RGBAFormat,
  Vector3,
} from "three";
import { smoothstep } from "three/src/math/MathUtils.js";
import {
  REFLECTION_HORIZON_FADE,
  REFLECTION_SKY_INTENSITY,
  REFLECTION_SKY_WIDTH,
  REFLECTION_SUN_FALLOFF,
  REFLECTION_SUN_HEIGHT,
  REFLECTION_SUN_INTENSITY,
} from "../../config/lighting";
import { SPOT_LIGHTS } from "./lightingRig";

const CHANNELS = 2 ** 2;
const OPAQUE = DataUtils.toHalfFloat(1);

function createReflectionSky() {
  const height = REFLECTION_SKY_WIDTH / 2;
  const data = new Uint16Array(REFLECTION_SKY_WIDTH * height * CHANNELS);

  const [x, , z] = SPOT_LIGHTS[0].position;
  const sun = new Vector3(x, REFLECTION_SUN_HEIGHT, z).normalize();
  const direction = new Vector3();

  for (let row = 0; row < height; row++) {
    const offset = row * REFLECTION_SKY_WIDTH;
    const elevation = ((row + 0.5) / height - 0.5) * Math.PI;
    const vertical = Math.sin(elevation);
    const horizontal = Math.cos(elevation);
    // dims to black straight down
    const haze = REFLECTION_SKY_INTENSITY * (1 + Math.min(0, vertical));
    const visibility = smoothstep(
      vertical,
      -REFLECTION_HORIZON_FADE,
      REFLECTION_HORIZON_FADE,
    );

    for (let column = 0; column < REFLECTION_SKY_WIDTH; column++) {
      const azimuth = ((2 * column + 1) / REFLECTION_SKY_WIDTH - 1) * Math.PI;

      direction.set(
        horizontal * Math.cos(azimuth),
        vertical,
        horizontal * Math.sin(azimuth),
      );

      const facing = Math.max(0, direction.dot(sun));
      const glow = REFLECTION_SUN_INTENSITY * facing ** REFLECTION_SUN_FALLOFF;
      const gray = DataUtils.toHalfFloat(haze + glow * visibility);

      data.set([gray, gray, gray, OPAQUE], (offset + column) * CHANNELS);
    }
  }

  const sky = new DataTexture(
    data,
    REFLECTION_SKY_WIDTH,
    height,
    RGBAFormat,
    HalfFloatType,
    EquirectangularReflectionMapping,
  );

  sky.minFilter = LinearFilter;
  sky.magFilter = LinearFilter;
  sky.needsUpdate = true;

  return sky;
}

/**
 * What metal reflects: a dim sky with a glow over the brightest light. Below the
 * horizon it dims to black, so sides keep their shine and undersides stay dark.
 */
export const REFLECTION_SKY = createReflectionSky();
