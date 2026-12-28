import {
  CubeCamera,
  LinearMipmapLinearFilter,
  Mesh,
  Scene,
  ShaderMaterial,
  WebGLCubeRenderTarget,
  type Object3D,
  type WebGLRenderer,
} from "three";
import {
  MAP_CAMERA_FAR,
  MAP_CAMERA_NEAR,
  MAP_SKY_REFLECTION_SIZE,
} from "../../config/maps";

export interface SkyReflection {
  dispose(): void;
}

// The water reflects the sky as it was when the map loaded, like the client's
// does when its real reflections are off
export function createSkyReflection(scene: Object3D, renderer: WebGLRenderer) {
  const sky = new Scene();
  const waters = new Set<ShaderMaterial>();

  scene.updateWorldMatrix(true, true);
  scene.traverse((object) => {
    if (
      !(object instanceof Mesh) ||
      !(object.material instanceof ShaderMaterial)
    ) {
      return;
    }

    if (object.material.userData.water) waters.add(object.material);
    if (!object.material.userData.sky) return;

    const copy = object.clone(false);

    copy.visible = true;
    copy.matrixAutoUpdate = false;
    copy.matrix.copy(object.matrixWorld);
    sky.add(copy);
  });

  if (waters.size === 0) return null;

  const target = new WebGLCubeRenderTarget(MAP_SKY_REFLECTION_SIZE, {
    generateMipmaps: true,
    minFilter: LinearMipmapLinearFilter,
  });
  const camera = new CubeCamera(MAP_CAMERA_NEAR, MAP_CAMERA_FAR, target);

  camera.update(renderer, sky);

  for (const water of waters) {
    water.uniforms.reflectionMap.value = target.texture;
  }

  return {
    dispose() {
      target.dispose();
    },
  } satisfies SkyReflection;
}
