import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useRef } from "react";
import type { PerspectiveCamera } from "three";
import {
  MAP_INSIDE_VEGETATION_FADE,
  MAP_SHADOW_BIAS,
  MAP_SHADOW_FAR_SCALE,
  MAP_SHADOW_MAP_SIZE,
  MAP_SHADOW_NEAR,
  MAP_SHADOW_NORMAL_BIAS,
} from "../../config/maps";
import { createAnimations } from "../../core/maps/animations";
import {
  collectBaseFlags,
  showBaseFlags,
  type BaseFlag,
} from "../../core/maps/baseFlags";
import { createBatches, type MapBatches } from "../../core/maps/batching";
import type { MapSceneExtras } from "../../core/maps/extras";
import { createGrassChunks, type MapGrass } from "../../core/maps/grass";
import { createLandscape, type Landscape } from "../../core/maps/landscape";
import { mapLighting } from "../../core/maps/lighting";
import {
  convertMaterials,
  mapFogStrength,
  mapTime,
  SHADOW_COLOR,
  SUN_DIRECTION,
} from "../../core/maps/materials";
import { ShadowReach } from "../../core/maps/shadowReach";
import {
  createSkyReflection,
  type SkyReflection,
} from "../../core/maps/skyReflection";
import {
  createStandardLighting,
  type StandardLighting,
} from "../../core/maps/standardLighting";
import { detachUndrawn, type UndrawnNodes } from "../../core/maps/undrawn";
import {
  collectVegetation,
  type VegetationVolume,
} from "../../core/maps/vegetation";
import type { MapViewFlight } from "../../core/maps/viewFlight";
import { useBaseSurface } from "../../hooks/useBaseSurface";
import { useMapModel } from "../../hooks/useMapModel";
import { useMapOverview } from "../../hooks/useMapOverview";
import { Maps } from "../../stores/maps";
import { createParticleSystem } from "../../three/particles/system";
import { MapSandboxBases } from "../MapSandboxBases";
import { MapSandboxSpawns } from "../MapSandboxSpawns";

interface MapSandboxModelProps {
  id: number;
  flight: MapViewFlight;
}

export function MapSandboxModel({ id, flight }: MapSandboxModelProps) {
  const { gltf, particleSources } = useMapModel(id);
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const particles = useRef<ReturnType<typeof createParticleSystem>>(null);
  const batches = useRef<MapBatches>(null);
  const grassChunks = useRef<MapGrass>(null);
  const landscape = useRef<Landscape>(null);
  const animations = useRef<ReturnType<typeof createAnimations>>(null);
  const skyReflection = useRef<SkyReflection>(null);
  const undrawn = useRef<UndrawnNodes>(null);
  const standardLighting = useRef<StandardLighting>(null);
  const vegetation = useRef<VegetationVolume[]>([]);
  const baseFlags = useRef<BaseFlag[]>([]);
  const shadowsStale = useRef(false);
  // a hidden tab gets no frames, so the first one back carries all that time
  const resumed = useRef(false);

  const fog = Maps.use((state) => state.fog);
  const mode = Maps.use((state) => state.mode);

  const info = gltf.scene.userData as MapSceneExtras;
  const { extent, sunDirection, sunPosition, shadowBounds, sun } =
    mapLighting(info);

  const shadowFar = extent * MAP_SHADOW_FAR_SCALE;

  const surface = useBaseSurface(gltf.scene);

  useMapOverview(gltf.scene);

  useLayoutEffect(() => {
    if (info.shadowColor !== undefined) {
      SHADOW_COLOR.set(...(info.shadowColor as [number, number, number]));
    }

    SUN_DIRECTION.set(...sunDirection).normalize();

    Maps.mutate((draft) => {
      draft.revealed = true;
    });
  }, [gltf]);

  useEffect(() => {
    function handleVisibilityChange() {
      if (!document.hidden) {
        resumed.current = true;
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  // The frame loop can draw before passive effects run, which would show the
  // model with its stock materials
  useLayoutEffect(() => {
    convertMaterials(gltf.scene);

    const shadowReach = new ShadowReach(gltf.scene, sunDirection);

    shadowReach.limitReceivers();
    standardLighting.current = createStandardLighting(gltf.scene, scene);
    particles.current = createParticleSystem(particleSources, info.fog ?? null);
    vegetation.current = collectVegetation(gltf.scene);
    baseFlags.current = collectBaseFlags(gltf.scene);
    batches.current = createBatches(gltf.scene);
    grassChunks.current = createGrassChunks(gltf.scene);
    landscape.current = createLandscape(gltf.scene, shadowReach);
    animations.current = createAnimations(
      gltf.scene,
      gltf.animations,
      batches.current,
    );
    skyReflection.current = createSkyReflection(gltf.scene, gl);
    // Last, since everything above looks its nodes up in the scene
    undrawn.current = detachUndrawn(gltf.scene, batches.current);
    gl.shadowMap.autoUpdate = false;
    scene.matrixWorldAutoUpdate = false;

    return () => {
      undrawn.current?.restore();
      standardLighting.current?.dispose();
      particles.current?.dispose();
      animations.current?.dispose();
      batches.current?.dispose();
      grassChunks.current?.dispose();
      landscape.current?.dispose();
      skyReflection.current?.dispose();
      gl.shadowMap.autoUpdate = true;
      scene.matrixWorldAutoUpdate = true;
    };
  }, [gltf]);

  useLayoutEffect(() => {
    showBaseFlags(baseFlags.current, batches.current!, mode);
    shadowsStale.current = true;
  }, [gltf, mode]);

  useFrame(({ clock, camera, scene }, delta) => {
    // picks up where it paused rather than catching up
    const step = resumed.current ? 0 : delta;

    resumed.current = false;
    mapTime.value = clock.elapsedTime;
    // The 2D map is rendered without fog
    mapFogStrength.value = fog ? 1 - flight.progress : 0;
    standardLighting.current?.setFogStrength(mapFogStrength.value);

    for (const volume of vegetation.current) {
      const inside = volume.box.containsPoint(camera.position);

      if (inside === volume.inside) {
        continue;
      }

      volume.inside = inside;
      batches.current?.setFade(
        volume.meshes,
        inside ? MAP_INSIDE_VEGETATION_FADE : 1,
      );
    }

    const drawsShadows = shadowsStale.current;

    if (drawsShadows) {
      // Shadows are only drawn once, so they're of every object at its closest
      // level, however far it is right now
      shadowsStale.current = false;
      gl.shadowMap.needsUpdate = true;
      batches.current?.showLevel(0);
    } else {
      batches.current?.update(camera as PerspectiveCamera);
    }

    animations.current?.update(step);
    particles.current?.update(step, camera);
    camera.updateMatrixWorld();
    scene.updateMatrixWorld();
    batches.current?.cull(drawsShadows ? null : camera);
    grassChunks.current?.update(camera);
    landscape.current?.update(camera as PerspectiveCamera);
  });

  return (
    <>
      <directionalLight
        castShadow
        color={sun.color as [number, number, number]}
        intensity={sun.intensity}
        position={sunPosition}
        shadow-mapSize={[MAP_SHADOW_MAP_SIZE, MAP_SHADOW_MAP_SIZE]}
        shadow-bias={-MAP_SHADOW_BIAS / (shadowFar - MAP_SHADOW_NEAR)}
        shadow-normalBias={MAP_SHADOW_NORMAL_BIAS}
        shadow-camera-left={shadowBounds.min.x}
        shadow-camera-right={shadowBounds.max.x}
        shadow-camera-top={shadowBounds.max.y}
        shadow-camera-bottom={shadowBounds.min.y}
        shadow-camera-near={MAP_SHADOW_NEAR}
        shadow-camera-far={shadowFar}
      />

      <group rotation={[-Math.PI / 2, 0, 0]}>
        <primitive object={gltf.scene} />
        <MapSandboxBases map={gltf.scene} surface={surface} />
        <MapSandboxSpawns />
      </group>
    </>
  );
}
