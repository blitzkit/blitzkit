import {
  CamouflageSlot,
  resolveCamouflageFashion,
  tiledDecal,
  tiledDecalTransform,
} from "@blitzkit/core";
import { CamouflageVisualType } from "@blitzkit/protos";
import { invalidate, useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import {
  NoColorSpace,
  RepeatWrapping,
  TextureLoader,
  type MeshStandardMaterial,
  type Texture,
} from "three";
import { api } from "../api/dynamic";
import {
  camouflageTextureURL,
  CamouflageTextureMap,
  type CamouflageTexture,
} from "../core/blitzkit/camouflageTextures";
import {
  BLITZKIT_MATERIALS_CAMOUFLAGE,
  type MaterialsCamouflageDef,
} from "../core/blitzkit/materialsCamouflageDef";
import {
  applyCamouflageShader,
  camouflageTime,
  camouflageUniforms,
  removeCamouflageShader,
} from "../core/three/camouflageShader";
import { Tankopedia } from "../stores/tankopedia";
import { useDuelModules } from "./useDuelModules";
import { useModel } from "./useModel";

const camouflageDefinitions = await api.camouflages();
const textureLoader = new TextureLoader();
const textures = new Map<string, Promise<Texture>>();

function loadTexture(texture: CamouflageTexture) {
  const url = camouflageTextureURL(texture);
  let loaded = textures.get(url);

  if (loaded === undefined) {
    loaded = textureLoader.loadAsync(url).then((loadedTexture) => {
      // the game's UVs, like the model's glTF textures
      loadedTexture.flipY = false;
      loadedTexture.wrapS = RepeatWrapping;
      loadedTexture.wrapT = RepeatWrapping;
      // the shader decodes colors itself, after animating them in sRGB
      loadedTexture.colorSpace = NoColorSpace;
      loadedTexture.needsUpdate = true;

      return loadedTexture;
    });
    // a failed load can be retried
    loaded.catch(() => textures.delete(url));

    textures.set(url, loaded);
  }

  return loaded;
}

function loadOptionalTexture(map: CamouflageTextureMap, path: string) {
  if (path === "") return Promise.resolve(null);

  return loadTexture({ map, path });
}

/**
 * Paints the protagonist's selected tiling camouflage onto materials of one
 * part. Parts of HullSkeleton (hull, turret, mask, gun) pass their slot;
 * the wheels and chassis pass none.
 */
export function useCamouflageMaterials(
  materials: MeshStandardMaterial[],
  slot: CamouflageSlot | undefined,
) {
  const camouflageId = Tankopedia.use((state) => state.camouflage);
  const tankId = Tankopedia.use((state) => state.protagonist.tank);
  const { tank } = useDuelModules("protagonist");
  const { gltf } = useModel(tankId);

  const fashion = useMemo(() => {
    if (camouflageId === undefined) return undefined;

    const camouflage = camouflageDefinitions.camouflages[camouflageId];
    const resolved = resolveCamouflageFashion(
      camouflage,
      tank.nation,
      tank.dev_name,
    );

    // skins and custom entities load as models instead
    if (
      resolved.visualType !==
      CamouflageVisualType.CAMOUFLAGE_VISUAL_TYPE_DECAL_MASK
    ) {
      return undefined;
    }

    return resolved;
  }, [camouflageId, tank]);

  useFrame(({ clock }) => {
    if (fashion === undefined || !fashion.animation.isAnimated) return;

    camouflageTime.value = clock.elapsedTime;
    invalidate();
  });

  // the old camouflage stays until the new one's textures are in
  useEffect(() => {
    const transform =
      fashion === undefined ? undefined : tiledDecalTransform(fashion, slot);
    let cancelled = false;

    async function paint(material: MeshStandardMaterial) {
      const extensions = material.userData.gltfExtensions;

      if (
        fashion === undefined ||
        extensions === undefined ||
        !(BLITZKIT_MATERIALS_CAMOUFLAGE in extensions)
      ) {
        removeCamouflageShader(material);

        return;
      }

      const definition = extensions[
        BLITZKIT_MATERIALS_CAMOUFLAGE
      ] as MaterialsCamouflageDef;
      const decal = tiledDecal(fashion, definition.pbr);

      if (decal.layers.length === 0) {
        removeCamouflageShader(material);

        return;
      }

      // meshes outside HullSkeleton aren't skinned, so they take layer 0
      const layer = decal.layers[slot === undefined ? 0 : decal.mapping[slot]];
      const [colorMap, alphaMap, mask, normalMap, roughnessMetallicMap] =
        await Promise.all([
          loadTexture({
            map: CamouflageTextureMap.Color,
            path: layer.colorMap,
          }),
          loadTexture({
            map: CamouflageTextureMap.Alpha,
            path: layer.colorMap,
          }),
          gltf.parser.getDependency(
            "texture",
            definition.maskTexture.index,
          ) as Promise<Texture>,
          loadOptionalTexture(CamouflageTextureMap.Normal, layer.normalMap),
          loadOptionalTexture(
            CamouflageTextureMap.RoughnessMetallic,
            layer.rmMap,
          ),
        ]);

      if (cancelled) return;

      const uniforms = camouflageUniforms(material);
      const { animation, emission } = fashion;
      const [scaleU, scaleV] = fashion.scale;

      uniforms.camouflageColorMap.value = colorMap;
      uniforms.camouflageAlphaMap.value = alphaMap;
      uniforms.camouflageMask.value = mask;
      uniforms.camouflageScale.value.set(
        scaleU * definition.scaleFactor,
        scaleV * definition.scaleFactor,
      );
      uniforms.camouflageTransform.value = transform!;
      uniforms.camouflageTileColor.value.fromArray(layer.tileColor);
      uniforms.camouflageNormalMap.value = normalMap;
      uniforms.camouflageNormalBlend.value = fashion.decalNormalBlend;
      uniforms.camouflageRoughnessMetallicMap.value = roughnessMetallicMap;
      uniforms.camouflageEmissiveColor.value.fromArray(emission.emissiveColor);
      uniforms.camouflageAnimationAmplitude.value = animation.aniAmplitude;
      uniforms.camouflageAnimationMiddle.value = animation.middle;
      uniforms.camouflageAnimationPower.value = animation.power;
      uniforms.camouflageAnimationSmooth.value = animation.smooth;
      uniforms.camouflageAnimationSpeed.value = animation.speed;
      uniforms.camouflageAnimationWaveLength.value = animation.waveLength;
      uniforms.camouflageAnimationWaveSpeed.value = animation.waveSpeed;
      uniforms.camouflageAnimationWidth.value = animation.width;

      // SCamouflageApplier's flags
      applyCamouflageShader(material, {
        pbr: definition.pbr,
        blendNormal:
          definition.pbr &&
          fashion.overrideTankNormalMap &&
          normalMap !== null &&
          material.normalMap !== null,
        overrideRoughnessMetallic:
          definition.pbr &&
          fashion.overrideTankRmMap &&
          roughnessMetallicMap !== null,
        animated: animation.isAnimated,
        animationMask: animation.isAnimated && animation.aniMask,
        emissiveColor: definition.pbr && emission.useBaseColorAlphaAsEmissive,
      });
      invalidate();
    }

    for (const material of materials) paint(material);

    return () => {
      cancelled = true;
    };
  }, [fashion, gltf, materials, slot]);

  useEffect(
    () => () => {
      for (const material of materials) removeCamouflageShader(material);

      invalidate();
    },
    [materials],
  );
}
