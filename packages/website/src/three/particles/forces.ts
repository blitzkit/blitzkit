import { Vector3 } from "three";
import { PARTICLE_WIND_SCALE } from "../../config/particles";
import { sample } from "./curves";
import { sampleNoise } from "./noise";
import {
  ParticleForceTiming,
  ParticleForceType,
  type ParticleForceDef,
} from "./types";

export interface Particle {
  age: number;
  life: number;
  position: Vector3;
  velocity: Vector3;
  width: number;
  height: number;
  angle: Vector3;
  spin: Vector3;
  frame: number;
  // Of the frame, from 0 to 1
  frameTime: number;
  // Where it falls in tables of random values
  seed: number;
  // Its own point on a sphere
  spherePoint: Vector3;
}

export interface ParticleForce {
  def: ParticleForceDef;
  direction: Vector3;
  // In the axes of the force, for where the effect is now
  position: Vector3;
}

const strength = new Vector3();
const pull = new Vector3();
const target = new Vector3();
const noise = new Vector3();

function progress(
  { timing }: ParticleForceDef,
  { age, life }: Particle,
  overLayer: number,
) {
  switch (timing) {
    case ParticleForceTiming.Constant:
      return 0;

    case ParticleForceTiming.OverLayer:
      return overLayer;

    case ParticleForceTiming.OverLife:
      return age / life;

    case ParticleForceTiming.Seconds:
      return age;
  }
}

// Ports ParticleForces::ApplyForce. The position and velocity are in the force's
// axes, and so is which way is down.
export function applyForce(
  { def, direction, position: center }: ParticleForce,
  particle: Particle,
  position: Vector3,
  velocity: Vector3,
  down: Vector3,
  overLayer: number,
  delta: number,
) {
  const time = progress(def, particle, overLayer);

  strength
    .set(
      sample(def.strength[0], time),
      sample(def.strength[1], time),
      sample(def.strength[2], time),
    )
    .multiplyScalar(delta);

  switch (def.type) {
    case ParticleForceType.Drag: {
      velocity.x *= Math.max(0, 1 - strength.x);
      velocity.y *= Math.max(0, 1 - strength.y);
      velocity.z *= Math.max(0, 1 - strength.z);
      break;
    }

    case ParticleForceType.Gravity: {
      velocity.addScaledVector(down, strength.x);
      break;
    }

    case ParticleForceType.Wind: {
      const overLife = particle.age / particle.life;
      const turbulence = sample(def.turbulence, time);
      let gust = 1;

      if (turbulence !== 0) {
        sampleNoise(overLife, def.turbulenceFrequency, particle.seed, noise);

        if (
          100 - def.backwardTurbulence > particle.seed % 100 &&
          noise.dot(direction) < 0
        ) {
          noise.negate();
        }

        position.addScaledVector(noise, turbulence * delta);
      }

      if (def.windFrequency !== 0) {
        sampleNoise(overLife, def.windFrequency, particle.seed, noise);

        gust = noise.x + def.windBias;
      }

      velocity.addScaledVector(
        direction,
        gust * strength.x * PARTICLE_WIND_SCALE,
      );
      break;
    }

    case ParticleForceType.PointGravity: {
      pull.subVectors(center, position);

      const distance = pull.length();

      pull.normalize();

      if (distance <= def.radius) {
        if (def.kills) particle.age = particle.life;
        else position.copy(center).addScaledVector(pull, -def.radius);

        break;
      }

      if (def.spreads) {
        target.copy(center).addScaledVector(particle.spherePoint, def.radius);
        pull.subVectors(target, position).normalize();
      }

      velocity.add(pull.multiply(strength));
      break;
    }

    case ParticleForceType.Vortex: {
      pull.subVectors(position, center).cross(direction).normalize();
      velocity.add(pull.multiply(strength));
      break;
    }
  }
}
