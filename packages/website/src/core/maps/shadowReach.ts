import {
  Box3,
  InstancedMesh,
  Matrix4,
  Mesh,
  Object3D,
  SkinnedMesh,
  Vector3,
} from "three";
import { MAP_SHADOW_REACH_MARGIN } from "../../config/maps";

const ORIGIN = new Vector3();
// Of the scene's own space
const UP = new Vector3(0, 0, 1);

const toSun = new Matrix4();
const box = new Box3();

// Where the shadows of whatever casts any can fall, so the rest of the map
// needn't look them up
export class ShadowReach {
  private sceneInverse: Matrix4;
  private sceneToSun: Matrix4;
  // Seen from the sun, which z points at
  private shadows: Box3[] = [];

  constructor(
    private scene: Object3D,
    sunDirection: [number, number, number],
  ) {
    const sun = new Vector3(...sunDirection).normalize();

    scene.updateMatrixWorld(true);
    this.sceneInverse = scene.matrixWorld.clone().invert();
    this.sceneToSun = new Matrix4().lookAt(sun, ORIGIN, UP).invert();

    scene.traverse((object) => {
      if (!(object instanceof Mesh) || !object.castShadow) return;

      const shadow = this.boxFromSun(object).clone();

      shadow.expandByScalar(MAP_SHADOW_REACH_MARGIN);
      shadow.min.z = -Infinity;
      this.shadows.push(shadow);
    });
  }

  // Takes a box in the space of the object
  reaches(object: Object3D, bounds: Box3) {
    const fromSun = this.toSunSpace(object, bounds);

    return this.shadows.some((shadow) => shadow.intersectsBox(fromSun));
  }

  // Those that move keep receiving, wherever they are
  limitReceivers() {
    this.limit(this.scene);
  }

  private limit(object: Object3D) {
    if (object.userData.animation !== undefined) return;

    if (
      object instanceof Mesh &&
      !(object instanceof InstancedMesh) &&
      !(object instanceof SkinnedMesh) &&
      object.receiveShadow
    ) {
      const fromSun = this.boxFromSun(object);

      object.receiveShadow = this.shadows.some((shadow) =>
        shadow.intersectsBox(fromSun),
      );
    }

    for (const child of object.children) this.limit(child);
  }

  private boxFromSun(mesh: Mesh) {
    if (mesh.geometry.boundingBox === null) mesh.geometry.computeBoundingBox();

    return this.toSunSpace(mesh, mesh.geometry.boundingBox!);
  }

  private toSunSpace(object: Object3D, bounds: Box3) {
    toSun
      .multiplyMatrices(this.sceneToSun, this.sceneInverse)
      .multiply(object.matrixWorld);

    return box.copy(bounds).applyMatrix4(toSun);
  }
}
