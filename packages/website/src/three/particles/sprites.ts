import type { BlitzkitParticleEffectDef } from "./types";

export function listParticleSprites<Sprite>(
  effect: BlitzkitParticleEffectDef<Sprite>,
) {
  return effect.emitters.flatMap(({ layers }) =>
    layers.map(({ sprite }) => sprite),
  );
}

export function mapParticleSprites<From, To>(
  effect: BlitzkitParticleEffectDef<From>,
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
  } satisfies BlitzkitParticleEffectDef<To>;
}
