import {
  resolveCamouflageFashion,
  tiledDecal,
  type CamouflageFashion,
} from "@blitzkit/core";
import { CamouflageVisualType, type TankDefinition } from "@blitzkit/protos";
import { invalidate, useFrame } from "@react-three/fiber";
import type { QuicklimeEvent } from "quicklime";
import { useEffect, useMemo, useRef } from "react";
import type { Material } from "three";
import { api } from "../api/dynamic";
import {
  TRANSITION_ANIMATION_TIME,
  transitionEvent,
} from "../components/Lighting";
import { Tankopedia } from "../stores/tankopedia";
import {
  camouflageSources,
  type BlitzkitMaterialsCamouflageSource,
} from "../three/camouflages/loader";
import { camouflageLight, camouflageTime } from "../three/camouflages/shader";
import {
  releaseCamouflageLayer,
  retainCamouflageLayer,
} from "../three/camouflages/textures";
import { DuelSide } from "../types/duelSide";
import { useDuelModules } from "./useDuelModules";
import { useModel } from "./useModel";

export interface Camouflage {
  fashion: CamouflageFashion;
  // by the model's own materials, not the clones that render
  sources: Map<Material, BlitzkitMaterialsCamouflageSource>;
}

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

function listLayers({ fashion, sources }: Camouflage) {
  return [...sources.values()].flatMap(
    ({ pbr }) => tiledDecal(fashion, pbr).layers,
  );
}

/**
 * The protagonist's tiling camouflage. A requested one replaces the last once
 * its textures are in and the lights are out, on every part at once.
 */
export function useCamouflage() {
  const tankId = Tankopedia.use(
    (state) => state.members[DuelSide.Protagonist].tank,
  );
  const requested = Tankopedia.use(
    (state) => state.loaders.camouflage.requested,
  );
  const loaded = Tankopedia.use((state) => state.loaders.camouflage.loaded);
  const skinPending = Tankopedia.use(
    (state) => state.loaders.skin.requested !== state.loaders.skin.loaded,
  );
  const requestedAt = useRef(0);
  const { tank } = useDuelModules(DuelSide.Protagonist);
  const gltf = useModel(tankId);
  const camouflage = useMemo(() => {
    const fashion = resolveTiledFashion(loaded, tank);

    if (fashion === undefined) return undefined;

    return { fashion, sources: camouflageSources(gltf) } satisfies Camouflage;
  }, [gltf, loaded, tank]);

  useEffect(() => {
    requestedAt.current = performance.now();
  }, [requested]);

  useEffect(() => {
    // a skin swaps in with the lights out, so what it replaces stays until then
    if (requested === undefined && skinPending) return;

    const fashion = resolveTiledFashion(requested, tank);
    const layers =
      fashion === undefined
        ? []
        : listLayers({ fashion, sources: camouflageSources(gltf) });
    let cancelled = false;
    let ready = false;
    let holding = false;

    // held for as long as it's requested, so the parts can let go of the
    // textures and take them back without loading them again
    async function retain() {
      await Promise.all(layers.map(retainCamouflageLayer));

      ready = true;
    }

    // swaps halfway through the lighting transition, which stays dark for
    // textures that take longer
    async function swap(retained: Promise<void>) {
      const darkAt = requestedAt.current + TRANSITION_ANIMATION_TIME * 1e3;
      const wait = Math.max(0, darkAt - performance.now());

      await new Promise((resolve) => setTimeout(resolve, wait));

      if (cancelled) return;

      if (!ready) {
        holding = true;
        Tankopedia.mutate((draft) => {
          draft.revealed = false;
        });
      }

      await retained;

      if (cancelled) return;

      Tankopedia.mutate((draft) => {
        draft.loaders.camouflage.loaded = requested;
        if (holding) draft.revealed = true;
      });
      holding = false;
    }

    const retained = retain();

    if (requested !== Tankopedia.state.loaders.camouflage.loaded) {
      swap(retained);
    }

    return () => {
      cancelled = true;

      if (holding) {
        Tankopedia.mutate((draft) => {
          draft.revealed = true;
        });
      }

      for (const layer of layers) releaseCamouflageLayer(layer);
    };
  }, [gltf, requested, skinPending, tank]);

  useFrame(({ clock }) => {
    if (camouflage === undefined || !camouflage.fashion.animation.isAnimated) {
      return;
    }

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

  return camouflage;
}
