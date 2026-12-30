import {
  DirectionalLight,
  Group,
  Mesh,
  NoToneMapping,
  OrthographicCamera,
  PCFSoftShadowMap,
  PerspectiveCamera,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
  type MeshStandardMaterial,
} from "three";
import {
  GLTFLoader,
  Line2,
  LineGeometry,
  LineMaterial,
  MeshoptDecoder,
} from "three-stdlib";
import {
  MAP_CAMERA_FAR,
  MAP_CAMERA_NEAR,
  MAP_SHADOW_BIAS,
  MAP_SHADOW_FAR_SCALE,
  MAP_SHADOW_MAP_SIZE,
} from "../../../../website/src/config/maps";
import {
  MAP_COVER_BORDER_COLOR,
  MAP_COVER_BORDER_WIDTH,
  MAP_COVER_CAMERA_FOV,
  MAP_COVER_ORTHOGRAPHIC_HEIGHT,
  MAP_COVER_ORTHOGRAPHIC_MARGIN,
  MAP_COVER_SETTLE_FRAMES,
  MAP_COVER_TIME,
  MapCoverProjection,
  type MapCoverCamera,
  type MapCoverView,
} from "../../../../website/src/config/mapCovers";
import { createAnimations } from "../../../../website/src/core/maps/animations";
import {
  collectBaseFlags,
  showBaseFlags,
} from "../../../../website/src/core/maps/baseFlags";
import { createBatches } from "../../../../website/src/core/maps/batching";
import type { MapSceneExtras } from "../../../../website/src/core/maps/extras";
import { mapLighting } from "../../../../website/src/core/maps/lighting";
import {
  convertMaterials,
  mapFogStrength,
  mapTime,
  SHADOW_COLOR,
  SUN_DIRECTION,
} from "../../../../website/src/core/maps/materials";
import { createSkyReflection } from "../../../../website/src/core/maps/skyReflection";
import { hideSpawnTanks } from "../../../../website/src/core/maps/spawnTanks";
import { createStandardLighting } from "../../../../website/src/core/maps/standardLighting";
import {
  ktx2Loader,
  loadKtx2Textures,
} from "../../../../website/src/three/ktx2Loader";
import { MapRenderOrder } from "../../../../website/src/types/mapRenderOrder";

export interface MapCoverOptions extends MapCoverView {
  url: string;
  camera: MapCoverCamera | undefined;
  // Leaves the sky and the border wall out and the background clear
  transparent: boolean;
}

declare global {
  interface Window {
    renderMapCover: (options: MapCoverOptions) => Promise<void>;
  }
}

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder());

ktx2Loader.setTranscoderPath("/basis/");

function nextFrame() {
  return new Promise((resolve) => requestAnimationFrame(resolve));
}

window.renderMapCover = async function ({
  url,
  width,
  height,
  projection,
  direction,
  distance,
  borders,
  shadows,
  camera: override,
  transparent,
}) {
  const canvas = document.querySelector("canvas")!;
  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    alpha: transparent,
    preserveDrawingBuffer: true,
  });

  if (transparent) {
    renderer.setClearColor(0x000000, 0);
    document.body.style.background = "transparent";
  }

  renderer.toneMapping = NoToneMapping;
  renderer.shadowMap.enabled = shadows;
  renderer.shadowMap.type = PCFSoftShadowMap;
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;

  loadKtx2Textures(loader, renderer);

  const gltf = await loader.loadAsync(url);
  const info = gltf.scene.userData as MapSceneExtras;
  const { extent, sunDirection, sunPosition, shadowBounds, sun } =
    mapLighting(info);
  const [sunRed, sunGreen, sunBlue] = sun.color;

  if (info.shadowColor !== undefined) {
    SHADOW_COLOR.set(...(info.shadowColor as [number, number, number]));
  }

  SUN_DIRECTION.set(...sunDirection).normalize();

  const scene = new Scene();
  const light = new DirectionalLight();
  const group = new Group();

  light.color.setRGB(sunRed, sunGreen, sunBlue);
  light.intensity = sun.intensity;
  light.castShadow = shadows;
  light.position.copy(sunPosition);
  light.shadow.mapSize.set(MAP_SHADOW_MAP_SIZE, MAP_SHADOW_MAP_SIZE);
  light.shadow.bias = MAP_SHADOW_BIAS;
  light.shadow.camera.left = shadowBounds.min.x;
  light.shadow.camera.right = shadowBounds.max.x;
  light.shadow.camera.top = shadowBounds.max.y;
  light.shadow.camera.bottom = shadowBounds.min.y;
  light.shadow.camera.near = 1;
  light.shadow.camera.far = extent * MAP_SHADOW_FAR_SCALE;
  group.rotation.x = -Math.PI / 2;
  group.add(gltf.scene);
  scene.add(light, group);

  if (transparent) {
    gltf.scene.traverse((object) => {
      const kind = (
        (object as Mesh).material as MeshStandardMaterial | undefined
      )?.userData.kind;

      if (kind === "sky" || kind === "border") {
        object.visible = false;
      }
    });
  }

  // The game tunes its fog for a camera on the ground
  mapFogStrength.value = 0;
  convertMaterials(gltf.scene);
  createStandardLighting(gltf.scene, scene).setFogStrength(
    mapFogStrength.value,
  );

  const batches = createBatches(gltf.scene);
  const animations = createAnimations(gltf.scene, gltf.animations, batches);
  const flags = collectBaseFlags(gltf.scene);

  createSkyReflection(gltf.scene, renderer);
  showBaseFlags(flags, batches, null);
  hideSpawnTanks(gltf.scene, batches);

  renderer.shadowMap.autoUpdate = false;
  scene.matrixWorldAutoUpdate = false;

  const [minX, minY, maxX, maxY] = info.playableBounds ?? [
    -extent,
    -extent,
    extent,
    extent,
  ];
  const [offsetX, offsetY, offsetZ] = override?.target ?? [0, 0, 0];
  const half = Math.max(maxX - minX, maxY - minY) / 2;
  const target = new Vector3(
    (minX + maxX) / 2 + offsetX,
    offsetZ,
    -((minY + maxY) / 2 + offsetY),
  );
  const [directionX, directionY, directionZ] = override?.direction ?? direction;
  const offset = new Vector3(directionX, directionY, directionZ).normalize();

  let camera: PerspectiveCamera | OrthographicCamera;

  if (override?.ground !== undefined) {
    const { position, lookAt, height, fov, horizon } = override.ground;

    scene.updateMatrixWorld(true);

    const hit = new Raycaster(
      new Vector3(position[0], MAP_COVER_ORTHOGRAPHIC_HEIGHT, -position[1]),
      new Vector3(0, -1, 0),
    )
      .intersectObjects(group.children, true)
      .find(({ object }) => object.visible);

    if (hit === undefined) {
      throw new Error(`Nothing to stand on at ${position.join(", ")}`);
    }

    // Tilting down by this much puts the horizon at the requested height
    const pitch = Math.atan(
      (1 - 2 * horizon) * Math.tan((fov * Math.PI) / 360),
    );
    const heading = new Vector3(
      lookAt[0] - position[0],
      0,
      -(lookAt[1] - position[1]),
    ).normalize();

    camera = new PerspectiveCamera(
      fov,
      width / height,
      MAP_CAMERA_NEAR,
      MAP_CAMERA_FAR,
    );
    camera.position.set(position[0], hit.point.y + height, -position[1]);
    camera.lookAt(
      camera.position
        .clone()
        .add(
          new Vector3(
            heading.x * Math.cos(pitch),
            -Math.sin(pitch),
            heading.z * Math.cos(pitch),
          ).multiplyScalar(100),
        ),
    );
  } else {
    switch (projection) {
      case MapCoverProjection.Perspective: {
        camera = new PerspectiveCamera(
          MAP_COVER_CAMERA_FOV,
          width / height,
          MAP_CAMERA_NEAR,
          MAP_CAMERA_FAR,
        );
        camera.position
          .copy(target)
          .addScaledVector(offset, half * (override?.distance ?? distance));

        break;
      }

      case MapCoverProjection.Orthographic: {
        const size = half * MAP_COVER_ORTHOGRAPHIC_MARGIN;

        camera = new OrthographicCamera(
          (-size * width) / height,
          (size * width) / height,
          size,
          -size,
          MAP_CAMERA_NEAR,
          MAP_CAMERA_FAR,
        );
        camera.position
          .copy(target)
          .addScaledVector(offset, MAP_COVER_ORTHOGRAPHIC_HEIGHT);
        // North is up on the minimap
        camera.up.set(0, 0, -1);

        break;
      }
    }

    camera.lookAt(target);
  }

  if (borders) {
    const top = MAP_COVER_ORTHOGRAPHIC_HEIGHT / 2;
    const line = new Line2(
      new LineGeometry().setPositions([
        minX,
        top,
        -minY,
        maxX,
        top,
        -minY,
        maxX,
        top,
        -maxY,
        minX,
        top,
        -maxY,
        minX,
        top,
        -minY,
      ]),
      new LineMaterial({
        color: MAP_COVER_BORDER_COLOR,
        linewidth: MAP_COVER_BORDER_WIDTH,
        resolution: new Vector2(width, height),
        depthTest: false,
        depthWrite: false,
      }),
    );

    // Nothing may be drawn over it
    line.renderOrder = MapRenderOrder.Sky + 1;
    scene.add(line);
  }

  for (let frame = 0; frame < MAP_COVER_SETTLE_FRAMES; frame++) {
    mapTime.value = MAP_COVER_TIME;

    switch (projection) {
      case MapCoverProjection.Perspective: {
        batches.update(camera);

        break;
      }

      // Seen from far above, distance LODs would hide most props
      case MapCoverProjection.Orthographic: {
        batches.showLevel(0);

        break;
      }
    }

    animations.update(0);
    camera.updateMatrixWorld();
    scene.updateMatrixWorld();
    batches.cull(null);
    renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);

    await nextFrame();
  }
};
