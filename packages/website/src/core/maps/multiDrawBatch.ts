import {
  BatchedMesh,
  Color,
  type Material,
  type Matrix4,
  type Mesh,
  type Vector3,
} from "three";
import { sumBy, uniq } from "lodash-es";
import type { MapBatch } from "../../types/mapBatch";

const color = new Color();

// Draws different geometries of one material, each instance on its own
export class MultiDrawBatch implements MapBatch {
  readonly mesh: BatchedMesh;

  private visibleCount: number;
  private changed = true;

  // The instances' ids are the indices of their matrices
  constructor(
    meshes: Mesh[],
    matrices: Matrix4[],
    private lights: Color[],
    private sorted: boolean,
  ) {
    const [first] = meshes;
    const geometries = uniq(meshes.map((mesh) => mesh.geometry));
    const vertexCount = sumBy(
      geometries,
      (geometry) => geometry.getAttribute("position").count,
    );
    const indexCount = sumBy(geometries, (geometry) => geometry.index!.count);

    this.visibleCount = meshes.length;
    this.mesh = new BatchedMesh(
      meshes.length,
      vertexCount,
      indexCount,
      first.material as Material,
    );

    const geometryIds = new Map(
      geometries.map((geometry) => [geometry, this.mesh.addGeometry(geometry)]),
    );

    this.mesh.frustumCulled = false;
    this.mesh.perObjectFrustumCulled = false;

    meshes.forEach((mesh, index) => {
      const id = this.mesh.addInstance(geometryIds.get(mesh.geometry)!);

      this.mesh.setMatrixAt(id, matrices[index]);
      this.mesh.setColorAt(id, lights[index]);
    });
  }

  setMatrix(id: number, matrix: Matrix4) {
    this.mesh.setMatrixAt(id, matrix);
    this.changed = true;
  }

  setVisible(id: number, visible: boolean) {
    if (this.mesh.getVisibleAt(id) === visible) return;

    this.mesh.setVisibleAt(id, visible);
    this.visibleCount += visible ? 1 : -1;
    this.changed = true;
  }

  setFade(id: number, fade: number) {
    color.copy(this.lights[id]).multiplyScalar(fade);
    this.mesh.setColorAt(id, color);
  }

  flush(cameraPosition: Vector3 | null, moved: boolean) {
    // Without anything to sort, the mesh keeps what it last drew
    this.mesh.sortObjects =
      this.sorted && (cameraPosition === null || moved || this.changed);
    this.mesh.visible = this.visibleCount > 0;
    this.changed = false;
  }

  dispose() {
    this.mesh.dispose();
  }
}
