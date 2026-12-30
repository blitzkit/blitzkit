import { times } from "lodash-es";
import {
  DataTexture,
  DataUtils,
  HalfFloatType,
  LinearFilter,
  RGBAFormat,
  type Texture,
} from "three";
import { PARTICLE_CURVE_SAMPLES } from "../../config/particles";
import type { ParticleKeys, ParticleLayerDef } from "./types";

// the rows of a layer's curve texture
export enum ParticleCurve {
  Color,
  // And how much of the sprite is left of its erosion
  Size,
}

export function sample(keys: ParticleKeys | undefined, time: number) {
  if (!keys || keys.length === 0) return 1;
  if (time <= keys[0][0]) return keys[0][1];

  for (let index = 1; index < keys.length; index++) {
    const [time1, value1] = keys[index];

    if (time <= time1) {
      const [time0, value0, hold] = keys[index - 1];

      if (hold) return value0;

      return value0 + ((value1 - value0) * (time - time0)) / (time1 - time0);
    }
  }

  return keys.at(-1)![1];
}

// bakes what changes over a particle's life, from birth to death along x
export function createCurveTexture({
  color,
  colorOverLife,
  alphaOverLife,
  sizeOverLife,
  erosion,
}: ParticleLayerDef<Texture>) {
  const progresses = times(
    PARTICLE_CURVE_SAMPLES,
    (index) => index / (PARTICLE_CURVE_SAMPLES - 1),
  );
  const colors = progresses.flatMap((time) => [
    color[0] * sample(colorOverLife?.[0], time),
    color[1] * sample(colorOverLife?.[1], time),
    color[2] * sample(colorOverLife?.[2], time),
    color[3] * sample(colorOverLife?.[3], time) * sample(alphaOverLife, time),
  ]);
  const sizes = progresses.flatMap((time) => [
    sample(sizeOverLife?.[0], time),
    sample(sizeOverLife?.[1] ?? sizeOverLife?.[0], time),
    sample(erosion?.overLife, time),
    0,
  ]);

  const rows = new Map([
    [ParticleCurve.Color, colors],
    [ParticleCurve.Size, sizes],
  ]);
  const data = new Uint16Array(rows.size * colors.length);

  for (const [row, values] of rows) {
    data.set(values.map(DataUtils.toHalfFloat), row * colors.length);
  }

  const texture = new DataTexture(
    data,
    PARTICLE_CURVE_SAMPLES,
    rows.size,
    RGBAFormat,
    HalfFloatType,
  );

  texture.magFilter = LinearFilter;
  texture.minFilter = LinearFilter;
  texture.needsUpdate = true;

  return texture;
}
