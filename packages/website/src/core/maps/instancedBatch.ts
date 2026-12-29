import {
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedMesh,
  Vector3,
  type Color,
  type Material,
  type Matrix4,
  type Mesh,
} from "three";
import type { MapBatch } from "../../types/mapBatch";

const position = new Vector3();

// Draws many instances of one geometry at once. Only the visible ones are in the
// mesh, so their order there isn't that of their ids.
export class InstancedBatch implements MapBatch {
  readonly mesh: InstancedMesh;

  private matrices: Matrix4[];
  private fades: number[];
  private visible: boolean[];
  private distances: number[];
  private order: number[] = [];
  private colors: InstancedBufferAttribute;
  private changed = true;

  // The instances' ids are the indices of their matrices
  constructor(
    source: Mesh,
    material: Material,
    matrices: Matrix4[],
    private lights: Color[],
    private sorted: boolean,
  ) {
    const count = matrices.length;

    this.matrices = matrices.map((matrix) => matrix.clone());
    this.fades = new Array<number>(count).fill(1);
    this.visible = new Array<boolean>(count).fill(true);
    this.distances = new Array<number>(count).fill(0);
    this.colors = new InstancedBufferAttribute(new Float32Array(count * 3), 3);
    this.mesh = new InstancedMesh(source.geometry, material, count);

    this.colors.setUsage(DynamicDrawUsage);
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.instanceColor = this.colors;
    this.mesh.frustumCulled = false;
  }

  setMatrix(id: number, matrix: Matrix4) {
    this.matrices[id].copy(matrix);
    this.changed = true;
  }

  setVisible(id: number, visible: boolean) {
    if (this.visible[id] === visible) return;

    this.visible[id] = visible;
    this.changed = true;
  }

  setFade(id: number, fade: number) {
    this.fades[id] = fade;
    this.changed = true;
  }

  flush(cameraPosition: Vector3 | null, moved: boolean) {
    if (!this.changed && !(this.sorted && moved)) return;

    this.changed = false;
    this.order.length = 0;

    for (let id = 0; id < this.matrices.length; id++) {
      if (this.visible[id]) this.order.push(id);
    }

    if (this.sorted && cameraPosition !== null) {
      for (const id of this.order) {
        position.setFromMatrixPosition(this.matrices[id]);
        this.distances[id] = position.distanceToSquared(cameraPosition);
      }

      this.order.sort((a, b) => this.distances[a] - this.distances[b]);
    }

    this.order.forEach((id, index) => {
      const fade = this.fades[id];
      const { r, g, b } = this.lights[id];

      this.mesh.setMatrixAt(index, this.matrices[id]);
      this.colors.setXYZ(index, r * fade, g * fade, b * fade);
    });

    for (const attribute of [this.mesh.instanceMatrix, this.colors]) {
      attribute.clearUpdateRanges();
      attribute.addUpdateRange(0, this.order.length * attribute.itemSize);
      attribute.needsUpdate = true;
    }

    this.mesh.count = this.order.length;
    this.mesh.visible = this.order.length > 0;
  }

  dispose() {
    this.mesh.dispose();
  }
}
