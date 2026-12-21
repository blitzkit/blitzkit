import { Box3, Mesh, type Object3D } from "three";
import { VEGETATION_COLLISION_TYPE } from "./materials";

export interface VegetationVolume {
  box: Box3;
  meshes: Object3D[];
  inside: boolean;
}

export function collectVegetation(scene: Object3D) {
  const volumes: VegetationVolume[] = [];

  scene.updateWorldMatrix(true, true);
  scene.traverse((object) => {
    if (object.userData.collision !== VEGETATION_COLLISION_TYPE) {
      return;
    }

    const meshes: Object3D[] = [];

    object.traverse((child) => {
      if (child instanceof Mesh) {
        meshes.push(child);
      }
    });

    if (meshes.length === 0) {
      return;
    }

    volumes.push({
      box: new Box3().setFromObject(object),
      meshes,
      inside: false,
    });
  });

  return volumes;
}
