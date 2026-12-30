import { times } from "lodash-es";
import { Vector2, Vector3 } from "three";
import { ImprovedNoise } from "three/addons/math/ImprovedNoise.js";
import {
  PARTICLE_NOISE_AMPLITUDE,
  PARTICLE_NOISE_OFFSETS,
  PARTICLE_NOISE_RANGE,
  PARTICLE_NOISE_SIZE,
} from "../../config/particles";

// Between the lattice's planes, on which the noise is 0
const PLANE = 0.5;

const perlin = new ImprovedNoise();
const spacing = PARTICLE_NOISE_RANGE / (PARTICLE_NOISE_SIZE - 1);
const offsets = PARTICLE_NOISE_OFFSETS.map(([x, y]) => new Vector2(x, y));

const table = times(PARTICLE_NOISE_SIZE, (x) =>
  times(PARTICLE_NOISE_SIZE, (y) => {
    const axes = offsets.map(
      (offset) =>
        PARTICLE_NOISE_AMPLITUDE *
        perlin.noise(x * spacing + offset.x, y * spacing + offset.y, PLANE),
    );

    return new Vector3().fromArray(axes);
  }),
);

// Ports GetNoiseValue
export function sampleNoise(
  overLife: number,
  frequency: number,
  seed: number,
  target: Vector3,
) {
  const row = seed % PARTICLE_NOISE_SIZE;
  const position = overLife * PARTICLE_NOISE_SIZE * frequency + row;
  const index = Math.floor(position);

  return target.lerpVectors(
    table[index % PARTICLE_NOISE_SIZE][row],
    table[(index + 1) % PARTICLE_NOISE_SIZE][row],
    position - index,
  );
}
