export enum ParticleBlending {
  Normal,
  Additive,
  AlphaAdditive,
}

/**
 * [time, value, hold] keys over a particle's life, time from 0 to 1; a held
 * key keeps its value until the next one
 */
export type ParticleKeys = number[][];

export enum ParticleForceType {
  Drag,
  Gravity,
  Wind,
}

export interface ParticleForceDef {
  type: ParticleForceType;
  /** per axis for drag */
  strength: number[];
  direction: number[];
}

/**
 * what a layer of a particle emitter needs at runtime; `Sprite` is the VFS
 * path when read, an index into the effect's sprites in a glTF document, a
 * texture info in the glTF JSON and a texture once loaded
 */
export interface ParticleLayerDef<Sprite> {
  sprite: Sprite;
  blending: ParticleBlending;
  billboard: boolean;
  /** the axes each emitter-facing quad spans, besides the billboard */
  facings: number[][][];
  /** a lone particle that respawns as it dies */
  single: boolean;
  /** particles follow the emitter, or stay where they were let go */
  inherit: boolean;
  forces: ParticleForceDef[];
  /** seconds into the effect it spawns between */
  startTime: number;
  endTime: number;
  /** spawns again after a pause, until `loopEndTime` */
  looped: boolean;
  loopEndTime: number;
  deltaTime: number;
  deltaVariation: number;
  loopVariation: number;
  /** fades quads as they turn edge on */
  fresnel?: { bias: number; power: number };
  number: number;
  numberVariation: number;
  life: number;
  lifeVariation: number;
  velocity: number;
  velocityVariation: number;
  size: number[];
  sizeVariation: number[];
  sizeOverLife?: ParticleKeys[];
  alphaOverLife?: ParticleKeys;
  colorOverLife?: ParticleKeys[];
  color: number[];
  /** degrees about each axis, billboards only turn about z */
  angle: number[];
  angleVariation: number[];
  spin: number[];
  spinVariation: number[];
  pivot: number[];
  lods: boolean[];
  /** takes on the fog of the scene it plays in */
  fog: boolean;
}

/** where an emitter spawns its particles, by the game's emitter types */
export enum ParticleShape {
  Point,
  Rect,
  Disc,
  Circle,
  Sphere,
}

export interface ParticleEmitterDef<Sprite> {
  position: number[];
  rotation: number[];
  scale: number[];
  direction: number[];
  range: number;
  shape: ParticleShape;
  radius: number;
  /** a rect's extent */
  size: number[];
  layers: ParticleLayerDef<Sprite>[];
}

/**
 * played from the node it sits on; a type rather than an interface, so
 * gltf-transform takes it as a plain JSON attribute of a property
 */
export type BlitzkitParticleEffectDef<Sprite> = {
  delay: number;
  /** seconds it plays for after the delay, forever when missing */
  duration?: number;
  /** seconds until it restarts */
  effectDuration: number;
  /** takes every particle away as it restarts */
  clearOnRestart: boolean;
  /** seconds into itself that it starts at */
  startFromTime: number;
  lodDistances?: number[];
  emitters: ParticleEmitterDef<Sprite>[];
};
