import type { ParticleEffectDef } from "./types";

export function listParticleSprites<Sprite>(effect: ParticleEffectDef<Sprite>) {
  return effect.emitters.flatMap(({ layers }) =>
    layers.map(({ sprite }) => sprite),
  );
}

export function mapParticleSprites<From, To>(
  effect: ParticleEffectDef<From>,
  map: (sprite: From) => To,
) {
  const emitters = effect.emitters.map((emitter) => ({
    ...emitter,

    layers: emitter.layers.map((layer) => ({
      ...layer,

      sprite: map(layer.sprite),
    })),
  }));

  return {
    ...effect,

    emitters,
  } satisfies ParticleEffectDef<To>;
}
