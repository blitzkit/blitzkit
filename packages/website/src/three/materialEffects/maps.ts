import type { MaterialEffectsDef } from "./types";

export function listEffectMaps<Map>({
  alphaMask,
  displacement,
  reflection,
}: MaterialEffectsDef<Map>) {
  return [
    alphaMask,
    displacement?.map,
    reflection?.cubemap,
    reflection?.mask,
  ].filter((map) => map !== undefined);
}

export function mapEffectMaps<From, To>(
  { shift, alphaMask, displacement, reflection }: MaterialEffectsDef<From>,
  map: (map: From) => To,
) {
  const effects: MaterialEffectsDef<To> = {};

  if (shift !== undefined) effects.shift = shift;
  if (alphaMask !== undefined) effects.alphaMask = map(alphaMask);

  if (displacement !== undefined) {
    effects.displacement = {
      ...displacement,

      map: map(displacement.map),
    };
  }

  if (reflection !== undefined) {
    const { cubemap, mask } = reflection;

    effects.reflection = {
      ...reflection,

      cubemap: map(cubemap),
      mask: mask === undefined ? undefined : map(mask),
    };
  }

  return effects;
}
