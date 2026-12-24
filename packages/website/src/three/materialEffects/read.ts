import type { ConfigArchive } from "@blitzkit/core";
import { isEmpty } from "lodash-es";
import { readFloatProperties } from "../../core/blitzkit/readFloatProperties";
import type { MaterialEffectsDef } from "./types";

export type MaterialSource = Partial<
  Pick<ConfigArchive, "enabledPresets" | "flags" | "fxName" | "properties">
> &
  Pick<ConfigArchive, "textures">;

// the defaults are those of the game's shaders
function readFloats(property: ArrayBuffer | undefined, defaults: number[]) {
  if (property === undefined) return defaults;

  return readFloatProperties(property, defaults.length);
}

export function readMaterialEffects({
  enabledPresets,
  flags,
  fxName,
  properties,
  textures,
}: MaterialSource) {
  const effects: MaterialEffectsDef<string> = {};

  if (flags?.TEXTURE0_ANIMATION_SHIFT === 1) {
    effects.shift = readFloats(properties?.tex0ShiftPerSecond, [0, 0]);
  }

  if (enabledPresets?.AlphaMask === true && textures.alphamask !== undefined) {
    effects.alphaMask = textures.alphamask;
  }

  if (
    flags?.VERTEX_DISPLACEMENT === 1 &&
    textures.vertexDisplacementMap !== undefined
  ) {
    const [scale] = readFloats(properties?.vertexDisplacementScale, [0]);
    const offsetRepeat = readFloats(
      properties?.vertexDisplacementMapUVOffsetScale,
      [0, 0, 1, 1],
    );

    effects.displacement = {
      map: textures.vertexDisplacementMap,
      scale,
      offset: offsetRepeat.slice(0, 2),
      repeat: offsetRepeat.slice(2),
      speed: readFloats(properties?.vertexDisplacementMapUVSpeed, [0, 0]),
    };
  }

  if (flags?.ENVIRONMENT_MAPPING === 1 && textures.cubemap !== undefined) {
    if (fxName?.endsWith("/Textured.material") === true) {
      const [brightness] = readFloats(
        properties?.reflectionBrightenEnvMap,
        [2.8],
      );

      effects.reflection = {
        cubemap: textures.cubemap,
        // materials-fp.sl always samples it
        mask: textures.envReflectionMask!,
        fresnel: readFloats(
          properties?.reflectionMetalFresnelReflectance,
          [0.5, 0.55, 0.3],
        ),
        // reflectionMultLightmap doubles it
        intensity: 2 * brightness,
      };
    } else {
      effects.reflection = {
        cubemap: textures.cubemap,
        fresnel: readFloats(
          properties?.metalFresnelReflectance,
          [0.5, 0.5, 0.5],
        ),
        intensity: 1,
      };
    }
  }

  return isEmpty(effects) ? undefined : effects;
}

// ALBEDO_TRANSFORM scales uvs about the texture's center
export function readAlbedoScale({ flags, properties }: MaterialSource) {
  if (
    flags?.ALBEDO_TRANSFORM !== 1 ||
    properties?.Tex0Transform === undefined
  ) {
    return;
  }

  // TODO: port its rotation and offset, which no tank has
  const matrix = readFloatProperties(properties.Tex0Transform, 16);

  return [matrix[0], matrix[5]] as const;
}
