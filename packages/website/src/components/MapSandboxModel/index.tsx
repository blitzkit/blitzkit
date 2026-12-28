import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useRef } from "react";
import type { PerspectiveCamera } from "three";
import { MAP_GRAPHICS } from "../../config/mapGraphics";
import {
  MAP_INSIDE_VEGETATION_FADE,
  MAP_SHADOW_BIAS,
  MAP_SHADOW_FAR_SCALE,
} from "../../config/maps";
import { createAnimations } from "../../core/maps/animations";
import { showBaseFlags } from "../../core/maps/baseFlags";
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
import { createReflections } from "../../core/maps/reflection";
import {
  collectVegetation,
  type VegetationVolume,
} from "../../core/maps/vegetation";
import type { MapViewFlight } from "../../core/maps/viewFlight";
import { useMapModel } from "../../hooks/useMapModel";
import { useMapOverview } from "../../hooks/useMapOverview";
import { Maps } from "../../stores/maps";
import { MapsPersistent } from "../../stores/mapsPersistent";
import { createParticleSystem } from "../../three/particles/system";
import { MapSandboxBases } from "../MapSandboxBases";
import { MapSandboxSpawns } from "../MapSandboxSpawns";

interface MapSandboxModelProps {
  id: number;
  flight: MapViewFlight;
  // Off while the GPU can't keep up, whatever the graphics settings
  grass: boolean;
}

export function MapSandboxModel({ id, flight, grass }: MapSandboxModelProps) {
  const { gltf, particleSources } = useMapModel(id);
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const particles = useRef<ReturnType<typeof createParticleSystem>>(null);
  const batches = useRef<MapBatches>(null);
  const grassChunks = useRef<MapGrass>(null);
  const landscape = useRef<Landscape>(null);
  const animations = useRef<ReturnType<typeof createAnimations>>(null);
  const reflections = useRef<ReturnType<typeof createReflections>>(null);
  const vegetation = useRef<VegetationVolume[]>([]);
  // a hidden tab gets no frames, so the first one back carries all that time
  const resumed = useRef(false);

  const fog = Maps.use((state) => state.fog);
  const mode = Maps.use((state) => state.mode);
  const graphics = MapsPersistent.use((state) => state.graphics);

  const config = MAP_GRAPHICS[graphics];
  const grassVisible = grass && config.grass;

  const info = gltf.scene.userData as MapSceneExtras;
  const { extent, sunDirection, sunPosition, shadowExtent } = mapLighting(info);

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
    particles.current = createParticleSystem(particleSources, info.fog ?? null);
    vegetation.current = collectVegetation(gltf.scene);
    batches.current = createBatches(gltf.scene);
    grassChunks.current = createGrassChunks(gltf.scene);
    landscape.current = createLandscape(gltf.scene);
    animations.current = createAnimations(
      gltf.scene,
      gltf.animations,
      batches.current,
    );
    reflections.current = createReflections(gltf.scene);
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
    scene.matrixWorldAutoUpdate = false;

    return () => {
      particles.current?.dispose();
      animations.current?.dispose();
      batches.current?.dispose();
      grassChunks.current?.dispose();
      landscape.current?.dispose();
      reflections.current?.dispose();
      gl.shadowMap.autoUpdate = true;
      scene.matrixWorldAutoUpdate = true;
    };
  }, [gltf]);

  useLayoutEffect(() => {
    showBaseFlags(gltf.scene, batches.current!, mode);
  }, [gltf, mode]);

  useLayoutEffect(() => {
    gltf.scene.traverse((object) => {
      if (object.userData.grass) object.visible = grassVisible;
    });
  }, [gltf, grassVisible]);

  useLayoutEffect(() => {
    gl.shadowMap.needsUpdate = true;
  }, [gl, config.shadowMapSize]);

  useFrame(({ clock, camera, scene }, delta) => {
    // picks up where it paused rather than catching up
    const step = resumed.current ? 0 : delta;

    resumed.current = false;
    mapTime.value = clock.elapsedTime;
    // The 2D map is rendered without fog
    mapFogStrength.value = fog ? 1 - flight.progress : 0;
    particles.current?.update(step, camera);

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

    if (
      batches.current?.update(
        camera as PerspectiveCamera,
        flight.detailDistanceScale,
      )
    ) {
      gl.shadowMap.needsUpdate = true;
    }

    if (animations.current?.update(step)) {
      gl.shadowMap.needsUpdate = true;
    }

    camera.updateMatrixWorld();
    scene.updateMatrixWorld();
    grassChunks.current?.update(camera);
    landscape.current?.update(camera as PerspectiveCamera);
    reflections.current?.update(gl, scene, camera);
  });

  return (
    <>
      {/* A shadow map keeps the size it was made with, so a new size takes a
      new light */}
      <directionalLight
        key={`sun-${config.shadowMapSize}`}
        castShadow={config.shadowMapSize !== null}
        position={sunPosition}
        shadow-mapSize={[config.shadowMapSize ?? 0, config.shadowMapSize ?? 0]}
        shadow-bias={MAP_SHADOW_BIAS}
        shadow-camera-left={-shadowExtent}
        shadow-camera-right={shadowExtent}
        shadow-camera-top={shadowExtent}
        shadow-camera-bottom={-shadowExtent}
        shadow-camera-near={1}
        shadow-camera-far={extent * MAP_SHADOW_FAR_SCALE}
      />

      <group rotation={[-Math.PI / 2, 0, 0]}>
        <primitive object={gltf.scene} />
        <MapSandboxBases map={gltf.scene} />
        <MapSandboxSpawns />
      </group>
    </>
  );
}
