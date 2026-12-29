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
  PointGravity,
  Vortex,
}

/** what a force's strength changes over */
export enum ParticleForceTiming {
  Constant,
  OverLayer,
  OverLife,
  /** of the particle */
  Seconds,
}

export interface ParticleForceDef {
  type: ParticleForceType;
  timing: ParticleForceTiming;
  /** along the world's axes, or the effect's */
  worldAlign: boolean;
  /** per axis, though some only read the first */
  strength: ParticleKeys[];
  direction: number[];
  /** from the effect */
  position: number[];
  /** what point gravity keeps particles out of, or kills them in */
  radius: number;
  kills: boolean;
  /** pulls each particle to its own point of the sphere, not to its center */
  spreads: boolean;
  /** how far wind blows particles off course */
  turbulence: ParticleKeys;
  turbulenceFrequency: number;
  /** percentage of particles that turbulence can blow against the wind */
  backwardTurbulence: number;
  windFrequency: number;
  windBias: number;
}

/** an acceleration */
export interface ParticleSimplifiedForceDef {
  worldAlign: boolean;
  force: number[];
  overLife?: ParticleKeys[];
}

/** how a sprite's frames are laid out, row by row */
export interface ParticleSheet {
  frames: number;
  columns: number;
  rows: number;
}

export interface ParticleAnimationDef {
  playing: boolean;
  fps: number;
  /** ignores the rate, and plays once over a particle's life */
  automatic: boolean;
  speedOverLife?: ParticleKeys;
  looped: boolean;
  /** fades each frame into the next */
  blended: boolean;
  randomStart: boolean;
}

/**
 * what a layer of a particle emitter needs at runtime; `Sprite` is the VFS
 * path when read, an index into the effect's sprites in a glTF document, a
 * texture info in the glTF JSON and a texture once loaded
 */
export interface ParticleLayerDef<Sprite> {
  sprite: Sprite;
  /** of sprites with several frames */
  sheet?: ParticleSheet;
  animation: ParticleAnimationDef;
  blending: ParticleBlending;
  billboard: boolean;
  /** the axes each emitter-facing quad spans, besides the billboard */
  facings: number[][][];
  /** a lone particle that respawns as it dies */
  single: boolean;
  /** particles follow the emitter, or stay where they were let go */
  inherit: boolean;
  forces: ParticleForceDef[];
  simplifiedForces: ParticleSimplifiedForceDef[];
  /** stretches quads along where they're going */
  long?: { base: number; factor: number };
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
  velocityOverLife?: ParticleKeys;
  size: number[];
  sizeVariation: number[];
  sizeOverLife?: ParticleKeys[];
  alphaOverLife?: ParticleKeys;
  /** eats away at the sprite from its faintest parts */
  erosion?: { overLife: ParticleKeys; acceleration: number };
  colorOverLife?: ParticleKeys[];
  color: number[];
  /** degrees about each axis, billboards only turn about z */
  angle: number[];
  angleVariation: number[];
  spin: number[];
  spinVariation: number[];
  spinOverLife?: ParticleKeys[];
  randomSpinDirection: boolean;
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
  /** its length scales the velocity of the particles */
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
  /** up to this many more seconds, picked anew each time it's played */
  delayVariation: number;
  /** takes on the scale of the node it's played from */
  inheritScale: boolean;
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
