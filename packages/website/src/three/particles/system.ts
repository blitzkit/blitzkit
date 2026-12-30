import {
  AdditiveBlending,
  Box3,
  DoubleSide,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix3,
  Matrix4,
  NormalBlending,
  Object3D,
  PlaneGeometry,
  ShaderMaterial,
  Sphere,
  Vector2,
  Vector3,
  type Camera,
  type Texture,
} from "three";
import { sc2ToGltfRotation } from "../../core/blitzkit/sc2Axes";
import {
  PARTICLE_CATCH_UP_STEPS,
  PARTICLE_NOISE_SIZE,
  PARTICLE_SPAWN_EPSILON,
  PARTICLE_STEP,
} from "../../config/particles";
import type { MapFog } from "../../core/maps/extras";
import {
  fogDefines,
  fogFragmentPars,
  fogUniforms,
  fogVertexPars,
} from "../../core/maps/materials/fog";
import { createCurveTexture, ParticleCurve, sample } from "./curves";
import { emissionWindows, runLength, type EmissionWindow } from "./emission";
import { applyForce, type Particle, type ParticleForce } from "./forces";
import type { BlitzkitParticleEffectSource } from "./loader";
import fragmentShader from "./shaders/fragment.glsl?raw";
import vertexShader from "./shaders/vertex.glsl?raw";
import {
  ParticleBlending,
  ParticleShape,
  type BlitzkitParticleEffectDef,
  type ParticleEmitterDef,
  type ParticleLayerDef,
  type ParticleSimplifiedForceDef,
} from "./types";

export interface ParticleSystem {
  empty: boolean;
  update(delta: number, camera: Camera): void;
  /** scales how bright the particles are, like emissive intensity */
  setIntensity(intensity: number): void;
  dispose(): void;
}

interface ParticleLayerPlayer {
  hide(): void;
  update(elapsed: number): void;
  setIntensity(intensity: number): void;
  dispose(): void;
}

// effects start at 1 when nothing picks a level by distance; the game only
// drops them to 0 on its lowest effects quality
const DEFAULT_LOD = 1;

const SINGLE_FRAME = { frames: 1, columns: 1, rows: 1 };

const WORLD_DOWN = new Vector3(0, -1, 0);
const GLTF_TO_SC2 = new Matrix3().setFromMatrix4(
  new Matrix4().makeRotationFromQuaternion(sc2ToGltfRotation).invert(),
);

const cameraPosition = new Vector3();
const effectPosition = new Vector3();
const sourceScale = new Vector3();
const toLocal = new Matrix4();
const corner = new Vector3();
const framePosition = new Vector3();
const frameVelocity = new Vector3();
const acceleration = new Vector3();
const linear = new Matrix3();

// The axes that forces act along, and how to get there from where a layer's
// particles are stepped
interface ForceFrame {
  forces: ParticleForce[];
  simplifiedForces: ParticleSimplifiedForceDef[];
  toFrame: Matrix3;
  fromFrame: Matrix3;
  // Of where the particles are stepped, in the frame
  origin: Vector3;
  down: Vector3;
}

function effectLod(distances: number[] | undefined, distance: number) {
  if (!distances) return DEFAULT_LOD;

  const index = distances.findIndex((maximum) => distance < maximum);

  return index === -1 ? distances.length : index;
}

// the range is how wide the whole cone is
function randomDirection(direction: Vector3, rangeDegrees: number) {
  const range = (rangeDegrees * Math.PI) / 180 / 2;
  const theta = Math.random() * range;
  const phi = Math.random() * Math.PI * 2;
  const axis =
    Math.abs(direction.z) < 0.99 ? new Vector3(0, 0, 1) : new Vector3(1, 0, 0);
  const tangent = new Vector3().crossVectors(direction, axis).normalize();
  const bitangent = new Vector3().crossVectors(direction, tangent);

  return direction
    .clone()
    .multiplyScalar(Math.cos(theta))
    .addScaledVector(tangent, Math.sin(theta) * Math.cos(phi))
    .addScaledVector(bitangent, Math.sin(theta) * Math.sin(phi))
    .normalize();
}

// degrees, each axis varied either way, to radians
function randomAngles(base: number[], variation: number[]) {
  return new Vector3(
    ...base.map(
      (angle, index) =>
        ((angle + variation[index] * (Math.random() * 2 - 1)) * Math.PI) / 180,
    ),
  );
}

// TODO: port shockwaves, and turning shapes along the emission vector
// circles lie across the emitter's x and y
function spawnOffset({ shape, radius, size }: ParticleEmitterDef<Texture>) {
  const angle = Math.random() * Math.PI * 2;

  switch (shape) {
    case ParticleShape.Point:
      return new Vector3();

    case ParticleShape.Rect:
      return new Vector3(
        ...size.map((extent) => (Math.random() - 0.5) * extent),
      );

    case ParticleShape.Disc:
    case ParticleShape.Circle: {
      const distance =
        shape === ParticleShape.Disc
          ? radius * Math.sqrt(Math.random())
          : radius;

      return new Vector3(
        distance * Math.cos(angle),
        distance * Math.sin(angle),
        0,
      );
    }

    case ParticleShape.Sphere:
      return new Vector3()
        .randomDirection()
        .multiplyScalar(radius * Math.cbrt(Math.random()));
  }
}

function createAttributes(capacity: number) {
  const attributes = {
    // How much of its life is over
    particleProgress: new InstancedBufferAttribute(
      new Float32Array(capacity),
      1,
    ),
    particlePosition: new InstancedBufferAttribute(
      new Float32Array(capacity * 3),
      3,
    ),
    particleVelocity: new InstancedBufferAttribute(
      new Float32Array(capacity * 3),
      3,
    ),
    particleSize: new InstancedBufferAttribute(
      new Float32Array(capacity * 2),
      2,
    ),
    particleAngle: new InstancedBufferAttribute(
      new Float32Array(capacity * 3),
      3,
    ),
    // The one it shows, the next one and how far it is between them
    particleFrame: new InstancedBufferAttribute(
      new Float32Array(capacity * 3),
      3,
    ),
  };

  for (const attribute of Object.values(attributes)) {
    attribute.setUsage(DynamicDrawUsage);
  }

  return attributes;
}

function createLayerMeshes(
  layer: ParticleLayerDef<Texture>,
  capacity: number,
  attributes: Record<string, InstancedBufferAttribute>,
  curves: Texture,
  sceneFog: MapFog | null,
) {
  const fog = layer.fog ? sceneFog : null;
  const sheet = layer.sheet ?? SINGLE_FRAME;
  const orientations = [
    ...(layer.billboard ? [undefined] : []),
    ...layer.facings,
  ];

  return orientations.map((axes) => {
    const geometry = new PlaneGeometry(1, 1);
    const material = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      blending:
        layer.blending === ParticleBlending.Normal
          ? NormalBlending
          : AdditiveBlending,
      defines: {
        ...fogDefines(fog),

        BLENDING_ADDITIVE: ParticleBlending.Additive,
        CURVE_COLOR: ParticleCurve.Color,
        CURVE_SIZE: ParticleCurve.Size,
      },
      uniforms: {
        ...fogUniforms(fog),

        curves: { value: curves },
        sprite: { value: layer.sprite },
        sheet: { value: new Vector2(sheet.columns, sheet.rows) },
        blended: { value: layer.animation.blended },
        erosionAcceleration: { value: layer.erosion?.acceleration ?? 0 },
        isLong: { value: layer.long !== undefined },
        longScale: {
          value: new Vector2(layer.long?.base ?? 0, layer.long?.factor ?? 0),
        },
        intensity: { value: 1 },
        blending: { value: layer.blending },
        inherit: { value: layer.inherit },
        facing: { value: axes !== undefined },
        axisX: { value: new Vector3(...(axes?.[0] ?? [1, 0, 0])) },
        axisY: { value: new Vector3(...(axes?.[1] ?? [0, 1, 0])) },
        pivot: { value: new Vector2(...layer.pivot) },
        fresnel: { value: layer.fresnel !== undefined },
        fresnelBias: { value: layer.fresnel?.bias ?? 0 },
        fresnelPower: { value: layer.fresnel?.power ?? 1 },
      },
      vertexShader: `${fogVertexPars}\n${vertexShader}`,
      fragmentShader: `${fogFragmentPars}\n${fragmentShader}`,
    });

    for (const [name, attribute] of Object.entries(attributes)) {
      geometry.setAttribute(name, attribute);
    }

    const mesh = new InstancedMesh(geometry, material, capacity);

    mesh.count = 0;
    mesh.visible = false;
    // particles are light, not something to drag on
    mesh.raycast = () => {};

    return mesh;
  });
}

function createForceFrame(
  { forces, simplifiedForces }: ParticleLayerDef<Texture>,
  worldAlign: boolean,
) {
  return {
    forces: forces
      .filter((def) => def.worldAlign === worldAlign)
      .map((def) => ({
        def,
        direction: new Vector3(...def.direction),
        position: new Vector3(...def.position),
      })),
    simplifiedForces: simplifiedForces.filter(
      (force) => force.worldAlign === worldAlign,
    ),
    toFrame: new Matrix3(),
    fromFrame: new Matrix3(),
    origin: new Vector3(),
    down: new Vector3(),
  } satisfies ForceFrame;
}

/**
 * spawns a layer's particles and steps them like the game's
 * ParticleEffectSystem::UpdateRegularParticleData
 */
function createLayerPlayer(
  effect: BlitzkitParticleEffectDef<Texture>,
  emitter: ParticleEmitterDef<Texture>,
  layer: ParticleLayerDef<Texture>,
  space: Object3D,
  basis: Object3D,
  fog: MapFog | null,
) {
  const longestLife = layer.life + layer.lifeVariation;
  const length = runLength(effect);
  // Bursts are over long before what they spawned
  const spawnTime =
    layer.looped || length < longestLife
      ? longestLife
      : Math.min(longestLife, layer.endTime - layer.startTime);
  const capacity = layer.single
    ? 1
    : Math.ceil((layer.number + layer.numberVariation) * spawnTime + 8);
  const end = effect.delay + (effect.duration ?? Infinity);
  const windows = emissionWindows(effect, layer);

  const emission = new Vector3(...emitter.direction);
  const emissionPower = emission.length();

  if (emissionPower === 0) emission.set(0, 0, 1);

  emission.normalize();

  const worldFrame = createForceFrame(layer, true);
  const effectFrame = createForceFrame(layer, false);
  const frames = [worldFrame, effectFrame].filter(
    ({ forces, simplifiedForces }) =>
      forces.length > 0 || simplifiedForces.length > 0,
  );

  const frameCount = (layer.sheet ?? SINGLE_FRAME).frames;
  const bounds = new Sphere();
  const reach = new Box3();
  const curves = createCurveTexture(layer);
  const attributes = createAttributes(capacity);
  const meshes = createLayerMeshes(layer, capacity, attributes, curves, fog);

  // Oldest first
  let particles: Particle[] = [];
  let window: EmissionWindow | null = null;
  let run = 0;
  let steppedUntil = effect.delay;
  let spawnedUntil = -Infinity;
  let spawnAccumulator = 0;
  let loneDeath = -Infinity;

  // From the middle of a quad to its corners, with its pivot
  const quadReach =
    (1 + Math.max(Math.abs(layer.pivot[0]), Math.abs(layer.pivot[1]))) / 2;

  function advance() {
    const { done, value } = windows.next();

    if (done) {
      window = null;

      return;
    }

    if (value.run !== window?.run) spawnAccumulator = 0;

    window = value;
  }

  // Particles that follow the emitter are stepped in its space, and the others in
  // the world
  function updateFrames() {
    basis.getWorldPosition(effectPosition);
    linear.setFromMatrix4(space.matrixWorld);

    for (const frame of frames) {
      if (frame === worldFrame) {
        frame.toFrame.copy(GLTF_TO_SC2);
        frame.origin.copy(effectPosition).applyMatrix3(GLTF_TO_SC2);

        for (const { def, position } of frame.forces) {
          position.fromArray(def.position).add(frame.origin);
        }

        // The game compares where these forces are in the world to where its
        // particles are from their emitter, when they follow it
        frame.origin.set(0, 0, 0);
      } else {
        toLocal.extractRotation(basis.matrixWorld).invert();
        frame.toFrame.setFromMatrix4(toLocal);

        if (layer.inherit) {
          space.getWorldPosition(frame.origin).sub(effectPosition);
        } else {
          frame.origin.copy(effectPosition).negate();
        }

        frame.origin.applyMatrix3(frame.toFrame);
      }

      frame.down.copy(WORLD_DOWN).applyMatrix3(frame.toFrame);

      if (layer.inherit) frame.toFrame.multiply(linear);

      frame.fromFrame.copy(frame.toFrame).invert();
    }
  }

  function animate(particle: Particle, overLife: number, delta: number) {
    const { playing, automatic, fps, speedOverLife, looped } = layer.animation;

    if (!playing || frameCount === 1) return;

    const rate = automatic ? frameCount / particle.life : fps;

    particle.frameTime += rate * sample(speedOverLife, overLife) * delta;

    const passed = Math.floor(particle.frameTime);

    particle.frameTime -= passed;
    particle.frame += passed;

    if (looped) particle.frame %= frameCount;
    else particle.frame = Math.min(particle.frame, frameCount - 1);
  }

  function step(particle: Particle, overLayer: number, delta: number) {
    particle.age += delta;

    if (particle.age >= particle.life) return;

    const overLife = particle.age / particle.life;
    const { position, velocity, angle, spin } = particle;
    const turn = (axis: number) =>
      delta *
      sample(layer.spinOverLife?.[axis] ?? layer.spinOverLife?.[0], overLife);

    position.addScaledVector(
      velocity,
      sample(layer.velocityOverLife, overLife) * delta,
    );
    angle.x += spin.x * turn(0);
    angle.y += spin.y * turn(1);
    angle.z += spin.z * turn(2);

    for (const frame of frames) {
      framePosition
        .copy(position)
        .applyMatrix3(frame.toFrame)
        .add(frame.origin);
      frameVelocity.copy(velocity).applyMatrix3(frame.toFrame);

      for (const force of frame.forces) {
        applyForce(
          force,
          particle,
          framePosition,
          frameVelocity,
          frame.down,
          overLayer,
          delta,
        );
      }

      for (const { force, overLife: scale } of frame.simplifiedForces) {
        acceleration
          .fromArray(force)
          .multiply(
            corner.set(
              sample(scale?.[0], overLife),
              sample(scale?.[1] ?? scale?.[0], overLife),
              sample(scale?.[2] ?? scale?.[0], overLife),
            ),
          );
        frameVelocity.addScaledVector(acceleration, delta);
      }

      position
        .copy(framePosition)
        .sub(frame.origin)
        .applyMatrix3(frame.fromFrame);
      velocity.copy(frameVelocity).applyMatrix3(frame.fromFrame);
    }

    animate(particle, overLife, delta);
  }

  // How much of the time it spawns for is over
  function layerProgress(elapsed: number) {
    if (window === null) return 1;

    const progress =
      (elapsed - window.from) / (layer.endTime - layer.startTime);

    return Math.min(1, Math.max(0, progress));
  }

  function spawn(birth: number, now: number) {
    const life = layer.life + layer.lifeVariation * Math.random();
    const position = spawnOffset(emitter);
    const velocity = randomDirection(emission, emitter.range).multiplyScalar(
      emissionPower *
        (layer.velocity + layer.velocityVariation * Math.random()),
    );
    const angle = randomAngles(layer.angle, layer.angleVariation);
    const spin = randomAngles(layer.spin, layer.spinVariation);
    const [width, height] = layer.size.map(
      (size, index) => size + layer.sizeVariation[index] * Math.random(),
    );
    const spherePoint = new Vector3().randomDirection();
    const seed = Math.floor(Math.random() * PARTICLE_NOISE_SIZE);

    if (layer.randomSpinDirection && Math.random() < 0.5) spin.negate();

    // particles that don't follow the emitter live in world space
    if (!layer.inherit) {
      velocity.add(position).applyMatrix4(space.matrixWorld);
      position.applyMatrix4(space.matrixWorld);
      velocity.sub(position);
    }

    const particle: Particle = {
      age: 0,
      life,
      position,
      velocity,
      width,
      height,
      angle,
      spin,
      frame: layer.animation.randomStart
        ? Math.floor(Math.random() * frameCount)
        : 0,
      frameTime: 0,
      seed,
      spherePoint,
    };

    step(particle, layerProgress(birth), now - birth);

    loneDeath = birth + life;

    if (particle.age >= life) return;
    if (particles.length === capacity) particles.shift();

    particles.push(particle);
  }

  function spawnLone(from: number, until: number) {
    let birth = Math.max(from, loneDeath);

    while (birth < until) {
      spawn(birth, until);

      if (loneDeath <= birth) return;

      birth = loneDeath;
    }
  }

  function spawnStream(from: number, until: number, now: number) {
    if (until <= from) return;

    const rate = layer.number + layer.numberVariation * Math.random();

    spawnAccumulator += (until - from) * rate;
    spawnedUntil = until;

    while (spawnAccumulator >= 1 - PARTICLE_SPAWN_EPSILON) {
      spawnAccumulator -= 1;
      spawn(until - Math.max(0, spawnAccumulator) / rate, now);
    }
  }

  function spawnUntil(from: number, elapsed: number) {
    if (effect.clearOnRestart && elapsed < end) {
      const currentRun = Math.floor((elapsed - effect.delay) / length);

      if (currentRun !== run) {
        particles = [];
        loneDeath = -Infinity;
      }

      run = currentRun;
    }

    while (window !== null && window.from < elapsed) {
      const start = Math.max(window.from, spawnedUntil, from);
      const until = Math.min(window.to, elapsed);

      if (layer.single) spawnLone(start, until);
      else spawnStream(start, until, elapsed);

      if (elapsed < window.to) return;

      advance();
    }
  }

  // Also makes up for the time it was hidden, as far back as anything could still
  // be alive from
  function stepUntil(elapsed: number) {
    const earliest = elapsed - longestLife;

    if (steppedUntil < earliest) {
      particles = [];
      steppedUntil = earliest;
    }

    const steps = Math.min(
      Math.ceil((elapsed - steppedUntil) / PARTICLE_STEP),
      PARTICLE_CATCH_UP_STEPS,
    );
    const delta = (elapsed - steppedUntil) / steps;

    for (let index = 0; index < steps; index++) {
      const from = steppedUntil;
      const overLayer = layerProgress(from);

      steppedUntil = index === steps - 1 ? elapsed : from + delta;

      for (const particle of particles) step(particle, overLayer, delta);

      particles = particles.filter(({ age, life }) => age < life);
      spawnUntil(from, steppedUntil);
    }
  }

  // Newest first, which the game draws the others over. Also finds where they all
  // are, in the space they are stepped in.
  function upload() {
    let largestSize = 0;

    reach.makeEmpty();

    particles.forEach((particle, index) => {
      const slot = particles.length - 1 - index;
      const { position, velocity, width, height, angle, frame } = particle;
      const overLife = particle.age / particle.life;
      let next = frame + 1;

      if (next === frameCount) {
        next = layer.animation.looped ? 0 : frame;
      }

      attributes.particleProgress.setX(slot, overLife);
      attributes.particlePosition.setXYZ(
        slot,
        position.x,
        position.y,
        position.z,
      );
      attributes.particleVelocity.setXYZ(
        slot,
        velocity.x,
        velocity.y,
        velocity.z,
      );
      attributes.particleSize.setXY(slot, width, height);
      attributes.particleAngle.setXYZ(slot, angle.x, angle.y, angle.z);
      attributes.particleFrame.setXYZ(slot, frame, next, particle.frameTime);

      const { sizeOverLife, long } = layer;
      const stretch =
        long === undefined
          ? 1
          : Math.max(1, long.base + long.factor * velocity.length());
      const size =
        Math.hypot(
          width * sample(sizeOverLife?.[0], overLife),
          height * sample(sizeOverLife?.[1] ?? sizeOverLife?.[0], overLife),
        ) * stretch;

      reach.expandByPoint(position);
      largestSize = Math.max(largestSize, size * quadReach);
    });

    for (const attribute of Object.values(attributes)) {
      attribute.clearUpdateRanges();
      attribute.addUpdateRange(0, particles.length * attribute.itemSize);
      attribute.needsUpdate = true;
    }

    updateBounds(largestSize);
  }

  // Three culls by the bounds in the mesh's space, which particles that don't
  // follow the emitter aren't in
  function updateBounds(largestSize: number) {
    reach.getBoundingSphere(bounds);

    const scale = space.matrixWorld.getMaxScaleOnAxis();

    if (layer.inherit) {
      // Billboards keep their size, whatever the emitter's scale
      bounds.radius += largestSize * Math.max(1, 1 / scale);

      return;
    }

    bounds.radius = (bounds.radius + largestSize * Math.max(1, scale)) / scale;
    bounds.center.applyMatrix4(toLocal.copy(space.matrixWorld).invert());
  }

  advance();

  for (const mesh of meshes) mesh.boundingSphere = bounds;

  space.add(...meshes);

  return {
    hide() {
      for (const mesh of meshes) mesh.visible = false;
    },

    update(elapsed) {
      if (elapsed > steppedUntil) {
        updateFrames();
        stepUntil(elapsed);
      }

      const alive = particles.length > 0;

      if (alive) upload();

      for (const mesh of meshes) {
        mesh.visible = alive;
        mesh.count = particles.length;
      }
    },

    setIntensity(intensity) {
      for (const { material } of meshes) {
        material.uniforms.intensity.value = intensity;
      }
    },

    dispose() {
      for (const mesh of meshes) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }

      curves.dispose();
    },
  } satisfies ParticleLayerPlayer;
}

/**
 * plays each effect in the space of its node, so it follows the node around
 */
export function createParticleSystem(
  sources: BlitzkitParticleEffectSource[],
  fog: MapFog | null,
) {
  const spaces: Object3D[] = [];
  const players: ParticleLayerPlayer[] = [];
  const updaters: (() => void)[] = [];
  let time = 0;

  for (const { node: source, effect: def } of sources) {
    const effect = {
      ...def,

      delay: def.delay + def.delayVariation * Math.random(),
    };
    // emitters are read in SC2 space, which this turns into the node's glTF
    // space, so what stays in emitter space is used as read
    const basis = new Object3D();
    let lod = DEFAULT_LOD;

    basis.quaternion.copy(sc2ToGltfRotation);
    source.add(basis);
    spaces.push(basis);

    updaters.push(() => {
      if (!effect.inheritScale) {
        source.getWorldScale(sourceScale);

        // Joints can be animated from nothing
        if (sourceScale.x * sourceScale.y * sourceScale.z !== 0) {
          basis.scale.set(
            1 / sourceScale.x,
            1 / sourceScale.z,
            1 / sourceScale.y,
          );
        }
      }

      source.getWorldPosition(effectPosition);
      lod = effectLod(
        effect.lodDistances,
        cameraPosition.distanceTo(effectPosition),
      );
    });

    for (const emitter of effect.emitters) {
      const space = new Object3D();

      space.position.fromArray(emitter.position);
      space.quaternion.fromArray(emitter.rotation);
      space.scale.fromArray(emitter.scale);
      basis.add(space);

      for (const layer of emitter.layers) {
        const player = createLayerPlayer(
          effect,
          emitter,
          layer,
          space,
          basis,
          fog,
        );

        players.push(player);
        updaters.push(() => {
          if (layer.lods[lod] !== true) {
            player.hide();

            return;
          }

          space.updateWorldMatrix(true, false);
          player.update(time);
        });
      }
    }
  }

  return {
    empty: sources.length === 0,
    update(delta, camera) {
      time += delta;
      camera.getWorldPosition(cameraPosition);

      for (const updater of updaters) updater();
    },
    setIntensity(intensity) {
      for (const player of players) player.setIntensity(intensity);
    },
    dispose() {
      for (const player of players) player.dispose();
      for (const space of spaces) space.removeFromParent();
    },
  } satisfies ParticleSystem;
}
