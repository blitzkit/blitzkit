import {
  CamouflageSlot,
  tiledDecal,
  tiledDecalTransform,
  type TiledDecalLayer,
} from "@blitzkit/core";
import { invalidate } from "@react-three/fiber";
import { useEffect } from "react";
import type { MeshStandardMaterial } from "three";
import {
  applyCamouflageShader,
  camouflageUniforms,
  removeCamouflageShader,
} from "../three/camouflages/shader";
import {
  releaseCamouflageLayer,
  retainCamouflageLayer,
} from "../three/camouflages/textures";
import type { BatchGroup } from "./useBatchGroups";
import type { Camouflage } from "./useCamouflage";

/**
 * Paints a tiling camouflage onto materials of one part. Parts of HullSkeleton
 * (hull, turret, mask, gun) pass their slot; the wheels and chassis pass none.
 */
export function useCamouflageMaterials(
  groups: BatchGroup[],
  slot: CamouflageSlot | undefined,
  camouflage: Camouflage | undefined,
) {
  // TODO: port UpdateFlatAlbedoParam, which gives painted materials
  // albedoFlatColor and the tracks albedoFlatColorTrack
  // TODO: port UpdateAdditionalEntitiesTextures
  useEffect(() => {
    const retained: TiledDecalLayer[] = [];
    let cancelled = false;

    function strip(material: MeshStandardMaterial) {
      removeCamouflageShader(material);
      invalidate();
    }

    async function paint({ source, material }: BatchGroup) {
      if (camouflage === undefined || !camouflage.sources.has(source)) {
        strip(material);

        return;
      }

      const { fashion } = camouflage;
      const { mask, scaleFactor, pbr } = camouflage.sources.get(source)!;
      const { layers, mapping } = tiledDecal(fashion, pbr);

      if (layers.length === 0) {
        strip(material);

        return;
      }

      // meshes outside HullSkeleton aren't skinned, so they take layer 0
      const layer = layers[slot === undefined ? 0 : mapping[slot]];

      retained.push(layer);

      const { colorMap, alphaMap, normalMap, roughnessMetallicMap } =
        await retainCamouflageLayer(layer);

      if (cancelled) return;

      const uniforms = camouflageUniforms(material);
      const { animation, emission } = fashion;
      const [scaleU, scaleV] = fashion.scale;

      uniforms.camouflageColorMap.value = colorMap;
      uniforms.camouflageAlphaMap.value = alphaMap;
      uniforms.camouflageMask.value = mask;
      uniforms.camouflageScale.value.set(
        scaleU * scaleFactor,
        scaleV * scaleFactor,
      );
      uniforms.camouflageTransform.value = tiledDecalTransform(fashion, slot);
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
        pbr,
        blendNormal:
          pbr &&
          fashion.overrideTankNormalMap &&
          normalMap !== null &&
          material.normalMap !== null,
        overrideRoughnessMetallic:
          pbr && fashion.overrideTankRmMap && roughnessMetallicMap !== null,
        animated: animation.isAnimated,
        animationMask: animation.isAnimated && animation.aniMask,
        emissiveColor: pbr && emission.useBaseColorAlphaAsEmissive,
      });
      invalidate();
    }

    for (const group of groups) paint(group);

    return () => {
      cancelled = true;

      for (const layer of retained) releaseCamouflageLayer(layer);
    };
  }, [camouflage, groups, slot]);

  useEffect(
    () => () => {
      for (const { material } of groups) removeCamouflageShader(material);

      invalidate();
    },
    [groups],
  );
}
