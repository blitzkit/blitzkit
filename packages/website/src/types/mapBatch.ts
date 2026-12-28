import type { Matrix4, Object3D, Vector3 } from "three";

// Many instances drawn by one object
export interface MapBatch {
  readonly mesh: Object3D;

  setMatrix(id: number, matrix: Matrix4): void;
  setVisible(id: number, visible: boolean): void;
  setFade(id: number, fade: number): void;
  // Readies what changed for drawing. The camera's position is in the scene's
  // space, and null draws in no particular order.
  flush(cameraPosition: Vector3 | null, moved: boolean): void;
  dispose(): void;
}
