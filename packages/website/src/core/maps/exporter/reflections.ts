import type { Texture } from "@gltf-transform/core";
import { sum } from "lodash-es";
import type { MapContext } from "./context";
import { equirectangular, equirectangularImage, readCubemap } from "./cubemap";
import { readFloat, readFloats, type EffectiveMaterial } from "./materials";
import { losslessTexture } from "./textures";

export interface ReflectionLoader {
  load(effective: EffectiveMaterial): Promise<Texture>;
  get(effective: EffectiveMaterial): Texture;
}

// Whether it reflects a cubemap, like the windows of buildings
export function isReflective({
  flags,
  textures,
  enabledPresets,
}: EffectiveMaterial) {
  return (
    (!!enabledPresets.ReflectionMask || flags.ENVIRONMENT_MAPPING === 1) &&
    "cubemap" in textures &&
    "envReflectionMask" in textures
  );
}

// Ports reflectionVectorEnvMapMult of materials-vp.sl, but for how much more
// reflects at an angle
// TODO: port that, the sun's highlight and how the lightmap darkens reflections
function reflectionBrightness({ properties }: EffectiveMaterial) {
  const reflectance = readFloats(
    properties.reflectionMetalFresnelReflectance,
    3,
  ) ?? [0.5, 0.55, 0.3];
  const intensity = readFloats(properties.cubemapIntensity, 3) ?? [1, 1, 1];
  const brightness =
    0.33 *
    sum(reflectance) *
    readFloat(properties.reflectionBrightenEnvMap, 2.8);

  return intensity.map((channel) => channel * brightness);
}

function keyOf(effective: EffectiveMaterial) {
  return [effective.textures.cubemap, ...reflectionBrightness(effective)].join(
    "-",
  );
}

// Cubemaps as bright as their materials reflect them
export function createReflectionLoader(context: MapContext) {
  const pending = new Map<string, Promise<Texture>>();
  const loaded = new Map<string, Texture>();

  async function read(effective: EffectiveMaterial, key: string) {
    const brightness = reflectionBrightness(effective);
    const cubemap = await readCubemap(context, effective.textures.cubemap);
    const pixels = equirectangular(cubemap);

    for (let index = 0; index < pixels.length; index++) {
      pixels[index] = Math.min(255, pixels[index] * brightness[index % 3]);
    }

    const image = equirectangularImage(pixels);
    const texture = await losslessTexture(context, "reflection", image);

    loaded.set(key, texture);

    return texture;
  }

  return {
    load(effective: EffectiveMaterial) {
      const key = keyOf(effective);

      if (!pending.has(key)) pending.set(key, read(effective, key));

      return pending.get(key)!;
    },

    get(effective: EffectiveMaterial) {
      return loaded.get(keyOf(effective))!;
    },
  } satisfies ReflectionLoader;
}
