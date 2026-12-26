import {
  CamouflageSlot,
  tiledDecal,
  tiledDecalTransform,
  type CamouflageFashion,
} from "@blitzkit/core";
import { invalidate } from "@react-three/fiber";
import { useEffect } from "react";
import type { MeshStandardMaterial } from "three";
import { Tankopedia } from "../stores/tankopedia";
import {
  loadCamouflageMask,
  materialCamouflage,
} from "../three/camouflages/mask";
import {
  applyCamouflageShader,
  camouflageUniforms,
  removeCamouflageShader,
} from "../three/camouflages/shader";
import { loadCamouflageLayer } from "../three/camouflages/textures";
import { DuelSide } from "../types/duelSide";
import { useModel } from "./useModel";

/**
 * Paints a tiling camouflage onto materials of one part. Parts of HullSkeleton
 * (hull, turret, mask, gun) pass their slot; the wheels and chassis pass none.
 */
export function useCamouflageMaterials(
  materials: MeshStandardMaterial[],
  slot: CamouflageSlot | undefined,
  fashion: CamouflageFashion | undefined,
) {
  const tankId = Tankopedia.use(
    (state) => state.members[DuelSide.Protagonist].tank,
  );
  const gltf = useModel(tankId);

  // TODO: port UpdateFlatAlbedoParam, which gives painted materials
  // albedoFlatColor and the tracks albedoFlatColorTrack
  // TODO: port UpdateAdditionalEntitiesTextures
  useEffect(() => {
    let cancelled = false;

    function strip(material: MeshStandardMaterial) {
      removeCamouflageShader(material);
      invalidate();
    }

    async function paint(material: MeshStandardMaterial) {
      const camouflage = materialCamouflage(material);

      if (fashion === undefined || camouflage === undefined) {
        strip(material);

        return;
      }

      const { layers, mapping } = tiledDecal(fashion, camouflage.pbr);

      if (layers.length === 0) {
        strip(material);

        return;
      }

      // meshes outside HullSkeleton aren't skinned, so they take layer 0
      const layer = layers[slot === undefined ? 0 : mapping[slot]];
      const [mask, { colorMap, alphaMap, normalMap, roughnessMetallicMap }] =
        await Promise.all([
          loadCamouflageMask(gltf, camouflage),
          loadCamouflageLayer(layer),
        ]);

      if (cancelled) return;

      const uniforms = camouflageUniforms(material);
      const { animation, emission } = fashion;
      const [scaleU, scaleV] = fashion.scale;

      uniforms.camouflageColorMap.value = colorMap;
      uniforms.camouflageAlphaMap.value = alphaMap;
      uniforms.camouflageMask.value = mask;
      uniforms.camouflageScale.value.set(
        scaleU * camouflage.scaleFactor,
        scaleV * camouflage.scaleFactor,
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
        pbr: camouflage.pbr,
        blendNormal:
          camouflage.pbr &&
          fashion.overrideTankNormalMap &&
          normalMap !== null &&
          material.normalMap !== null,
        overrideRoughnessMetallic:
          camouflage.pbr &&
          fashion.overrideTankRmMap &&
          roughnessMetallicMap !== null,
        animated: animation.isAnimated,
        animationMask: animation.isAnimated && animation.aniMask,
        emissiveColor: camouflage.pbr && emission.useBaseColorAlphaAsEmissive,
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
