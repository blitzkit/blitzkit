import {
  AdditiveBlending,
  Box3,
  DoubleSide,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  NormalBlending,
  Object3D,
  PlaneGeometry,
  ShaderMaterial,
  Sphere,
  Vector2,
  Vector3,
  type Camera,
  type IUniform,
  type Texture,
} from "three";
import {
  sc2ToGltfRotation,
  sc2ToGltfScale,
  sc2ToGltfVector,
} from "../../core/blitzkit/sc2Axes";
import { PARTICLE_SPAWN_EPSILON } from "../../config/particles";
import type { MapFog } from "../../core/maps/extras";
import {
  fogDefines,
  fogFragmentPars,
  fogUniforms,
  fogVertexPars,
} from "../../core/maps/materials/fog";
import { createCurveTexture, ParticleCurve } from "./curves";
import { emissionWindows, runLength, type EmissionWindow } from "./emission";
import type { BlitzkitParticleEffectSource } from "./loader";
import fragmentShader from "./shaders/fragment.glsl?raw";
import vertexShader from "./shaders/vertex.glsl?raw";
import {
  ParticleBlending,
  ParticleForceType,
  ParticleShape,
  type BlitzkitParticleEffectDef,
  type ParticleEmitterDef,
  type ParticleLayerDef,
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

const WORLD_DOWN = new Vector3(0, -1, 0);

const cameraPosition = new Vector3();
const effectPosition = new Vector3();
const localDown = new Vector3();
const toLocal = new Matrix4();
const spawnCenter = new Vector3();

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
    particleBirth: new InstancedBufferAttribute(new Float32Array(capacity), 1),
    particleLife: new InstancedBufferAttribute(new Float32Array(capacity), 1),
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
    particleSpin: new InstancedBufferAttribute(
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
  motion: Record<string, IUniform>,
  sceneFog: MapFog | null,
) {
  const fog = layer.fog ? sceneFog : null;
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
        ...motion,

        sprite: { value: layer.sprite },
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

/**
 * spawns a layer's particles, writing each one down once as it's born; the
 * shader works out where that has taken it since
 */
function createLayerPlayer(
  effect: BlitzkitParticleEffectDef<Texture>,
  emitter: ParticleEmitterDef<Texture>,
  layer: ParticleLayerDef<Texture>,
  space: Object3D,
  time: IUniform<number>,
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

  if (emission.lengthSq() === 0) emission.set(0, 0, 1);

  emission.normalize();

  const acceleration = new Vector3();
  const wind = new Vector3();
  const drag = new Vector3();
  let gravity = 0;

  for (const { type, strength, direction } of layer.forces) {
    switch (type) {
      case ParticleForceType.Drag: {
        // a drag given as one value applies to every axis
        const [x, y = x, z = y] = strength;
        const axes = [x, y, z];

        drag.add(new Vector3(...(layer.inherit ? axes : sc2ToGltfScale(axes))));

        break;
      }

      case ParticleForceType.Gravity: {
        gravity += strength[0];

        break;
      }

      case ParticleForceType.Wind: {
        // forces are read in SC2 axes, which world space isn't in
        const axes = layer.inherit ? direction : sc2ToGltfVector(direction);

        wind.addScaledVector(new Vector3(...axes).normalize(), strength[0]);

        break;
      }
    }
  }

  const bounds = new Sphere();
  const curves = createCurveTexture(layer);
  const attributes = createAttributes(capacity);
  const meshes = createLayerMeshes(
    layer,
    capacity,
    attributes,
    {
      time,
      curves: { value: curves },
      acceleration: { value: acceleration },
      drag: { value: drag },
    },
    fog,
  );

  let window: EmissionWindow | null = null;
  let run = 0;
  let spawned = 0;
  let spawnedUntil = -Infinity;
  let spawnAccumulator = 0;
  let loneDeath = -Infinity;
  let lastDeath = -Infinity;

  // Around everywhere that what was spawned can get to, in the space it lives in
  const reach = new Box3();
  let largestSize = 0;

  // Drag that speeds particles up would take them further than their velocity
  const bounded = drag.x >= 0 && drag.y >= 0 && drag.z >= 0;
  const growth = Math.max(
    1,
    ...(layer.sizeOverLife ?? []).flatMap((keys) =>
      keys.map(([, value]) => value),
    ),
  );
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

  function clear() {
    attributes.particleLife.array.fill(0);
    attributes.particleLife.clearUpdateRanges();
    attributes.particleLife.addUpdateRange(0, capacity);
    attributes.particleLife.needsUpdate = true;
    loneDeath = -Infinity;
    lastDeath = -Infinity;
  }

  function growReach(
    birth: number,
    life: number,
    position: Vector3,
    velocity: Vector3,
    size: number,
  ) {
    if (birth >= lastDeath) {
      reach.makeEmpty();
      largestSize = 0;
    }

    const distance =
      velocity.length() * life + (acceleration.length() * life ** 2) / 2;

    spawnCenter.copy(position).addScalar(distance);
    reach.expandByPoint(spawnCenter);
    spawnCenter.copy(position).subScalar(distance);
    reach.expandByPoint(spawnCenter);

    largestSize = Math.max(largestSize, size * growth * quadReach);
    lastDeath = Math.max(lastDeath, birth + life);
  }

  // Three culls by the bounds in the mesh's space, which particles that don't
  // follow the emitter aren't in
  function updateBounds() {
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

  function spawn(birth: number) {
    // no more are ever alive at once than there are slots
    const slot = spawned % capacity;
    const life = layer.life + layer.lifeVariation * Math.random();
    const position = spawnOffset(emitter);
    const velocity = randomDirection(emission, emitter.range).multiplyScalar(
      layer.velocity + layer.velocityVariation * Math.random(),
    );
    const angle = randomAngles(layer.angle, layer.angleVariation);
    const spin = randomAngles(layer.spin, layer.spinVariation);
    const [width, height] = layer.size.map(
      (size, index) => size + layer.sizeVariation[index] * Math.random(),
    );

    // particles that don't follow the emitter live in world space
    if (!layer.inherit) {
      velocity.add(position).applyMatrix4(space.matrixWorld);
      position.applyMatrix4(space.matrixWorld);
      velocity.sub(position);
    }

    attributes.particleBirth.setX(slot, birth);
    attributes.particleLife.setX(slot, life);
    attributes.particlePosition.setXYZ(slot, ...position.toArray());
    attributes.particleVelocity.setXYZ(slot, ...velocity.toArray());
    attributes.particleSize.setXY(slot, width, height);
    attributes.particleAngle.setXYZ(slot, ...angle.toArray());
    attributes.particleSpin.setXYZ(slot, ...spin.toArray());

    for (const attribute of Object.values(attributes)) {
      attribute.addUpdateRange(slot * attribute.itemSize, attribute.itemSize);
      attribute.needsUpdate = true;
    }

    growReach(birth, life, position, velocity, Math.hypot(width, height));

    spawned++;
    loneDeath = birth + life;
  }

  function spawnLone(from: number, until: number) {
    let birth = Math.max(from, loneDeath);

    while (birth < until) {
      spawn(birth);

      if (loneDeath <= birth) return;

      birth = loneDeath;
    }
  }

  function spawnStream(from: number, until: number) {
    if (until <= from) return;

    const rate = layer.number + layer.numberVariation * Math.random();

    spawnAccumulator += (until - from) * rate;
    spawnedUntil = until;

    while (spawnAccumulator >= 1 - PARTICLE_SPAWN_EPSILON) {
      spawnAccumulator -= 1;
      spawn(until - Math.max(0, spawnAccumulator) / rate);
    }
  }

  // Makes up for the time it was hidden, as far back as anything could still be
  // alive from
  function spawnUntil(elapsed: number) {
    let earliest = elapsed - longestLife;

    if (effect.clearOnRestart && elapsed < end) {
      const currentRun = Math.floor((elapsed - effect.delay) / length);
      const runStart = effect.delay + currentRun * length;

      if (currentRun !== run) clear();

      run = currentRun;
      earliest = Math.max(earliest, runStart - effect.startFromTime);
    }

    while (window !== null && window.from < elapsed) {
      const from = Math.max(window.from, spawnedUntil, earliest);
      const until = Math.min(window.to, elapsed);

      if (layer.single) spawnLone(from, until);
      else spawnStream(from, until);

      if (elapsed < window.to) return;

      advance();
    }
  }

  advance();

  for (const mesh of meshes) {
    mesh.frustumCulled = bounded;
    mesh.boundingSphere = bounds;
  }

  space.add(...meshes);

  return {
    hide() {
      for (const mesh of meshes) mesh.visible = false;
    },

    update(elapsed) {
      if (layer.inherit) {
        toLocal.copy(space.matrixWorld).invert();
        localDown.copy(WORLD_DOWN).transformDirection(toLocal);
        acceleration.copy(wind).addScaledVector(localDown, gravity);
      } else {
        acceleration.copy(wind).addScaledVector(WORLD_DOWN, gravity);
      }

      if (elapsed >= effect.delay) spawnUntil(elapsed);

      const alive = elapsed < lastDeath;

      if (alive) updateBounds();

      for (const mesh of meshes) {
        mesh.visible = alive;
        mesh.count = Math.min(spawned, capacity);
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
  const time = { value: 0 };

  for (const { node: source, effect } of sources) {
    // emitters are read in SC2 space, which this turns into the node's glTF
    // space, so what stays in emitter space is used as read
    const basis = new Object3D();
    let lod = DEFAULT_LOD;

    basis.quaternion.copy(sc2ToGltfRotation);
    source.add(basis);
    spaces.push(basis);

    updaters.push(() => {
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
          time,
          fog,
        );

        players.push(player);
        updaters.push(() => {
          if (layer.lods[lod] !== true) {
            player.hide();

            return;
          }

          space.updateWorldMatrix(true, false);
          player.update(time.value);
        });
      }
    }
  }

  return {
    empty: sources.length === 0,
    update(delta, camera) {
      time.value += delta;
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
