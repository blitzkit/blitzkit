import {
  resolveCamouflageFashion,
  tiledDecal,
  type CamouflageFashion,
} from "@blitzkit/core";
import { CamouflageVisualType, type TankDefinition } from "@blitzkit/protos";
import { invalidate, useFrame, type ObjectMap } from "@react-three/fiber";
import type { QuicklimeEvent } from "quicklime";
import { useEffect, useMemo } from "react";
import type { GLTF } from "three-stdlib";
import { api } from "../api/dynamic";
import { transitionEvent } from "../components/Lighting";
import { Tankopedia } from "../stores/tankopedia";
import {
  loadCamouflageMask,
  materialCamouflage,
} from "../three/camouflages/mask";
import { camouflageLight, camouflageTime } from "../three/camouflages/shader";
import { loadCamouflageLayer } from "../three/camouflages/textures";
import { useDuelModules } from "./useDuelModules";
import { useModel } from "./useModel";

const camouflageDefinitions = await api.camouflages();

function resolveTiledFashion(id: number | undefined, tank: TankDefinition) {
  if (id === undefined) return undefined;

  const fashion = resolveCamouflageFashion(
    camouflageDefinitions.camouflages[id],
    tank.nation,
    tank.dev_name,
  );

  // skins and custom entities load as models instead
  if (
    fashion.visualType !==
    CamouflageVisualType.CAMOUFLAGE_VISUAL_TYPE_DECAL_MASK
  ) {
    return undefined;
  }

  return fashion;
}

async function loadTextures(
  gltf: GLTF & ObjectMap,
  fashion: CamouflageFashion,
) {
  const camouflages = Object.values(gltf.materials)
    .map(materialCamouflage)
    .filter((camouflage) => camouflage !== undefined);

  await Promise.all(
    camouflages.flatMap((camouflage) => [
      loadCamouflageMask(gltf, camouflage),
      ...tiledDecal(fashion, camouflage.pbr).layers.map(loadCamouflageLayer),
    ]),
  );
}

/**
 * The protagonist's tiling camouflage. A requested one replaces the last once
 * its textures are in, on every part at once.
 */
export function useCamouflage() {
  const tankId = Tankopedia.use((state) => state.protagonist.tank);
  const requested = Tankopedia.use(
    (state) => state.loaders.camouflage.requested,
  );
  const loaded = Tankopedia.use((state) => state.loaders.camouflage.loaded);
  const skinPending = Tankopedia.use(
    (state) => state.loaders.skin.requested !== state.loaders.skin.loaded,
  );
  const { tank } = useDuelModules("protagonist");
  const gltf = useModel(tankId);
  const fashion = useMemo(
    () => resolveTiledFashion(loaded, tank),
    [loaded, tank],
  );

  useEffect(() => {
    if (requested === Tankopedia.state.loaders.camouflage.loaded) return;

    // a skin swaps in with the lights out, so what it replaces stays until then
    if (requested === undefined && skinPending) return;

    let cancelled = false;

    async function load() {
      const requestedFashion = resolveTiledFashion(requested, tank);

      if (requestedFashion !== undefined) {
        await loadTextures(gltf, requestedFashion);
      }

      if (cancelled) return;

      Tankopedia.mutate((draft) => {
        draft.loaders.camouflage.loaded = requested;
      });
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [gltf, requested, skinPending, tank]);

  useFrame(({ clock }) => {
    if (fashion === undefined || !fashion.animation.isAnimated) return;

    camouflageTime.value = clock.elapsedTime;

    invalidate();
  });

  // emissive camouflages fade with the lights, like useSilhouette's materials
  useEffect(() => {
    function handleTransitionEvent(event: QuicklimeEvent<number>) {
      camouflageLight.value = event.data;
    }

    camouflageLight.value = transitionEvent.last!;

    transitionEvent.on(handleTransitionEvent);

    return () => {
      transitionEvent.off(handleTransitionEvent);
    };
  }, []);

  return fashion;
}
