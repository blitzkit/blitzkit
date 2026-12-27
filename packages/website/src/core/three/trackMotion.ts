import type { ThreeEvent } from "@react-three/fiber";
import {
  BatchedMesh,
  Matrix4,
  Vector2,
  Vector3,
  type BufferAttribute,
  type Mesh,
} from "three";

// How the pressed point of a track moves in world space per texture height
// scrolled, or null where the texture is collapsed and doesn't move
export function trackMotion(event: ThreeEvent<PointerEvent>) {
  const mesh = event.object as Mesh;
  const { a, b, c } = event.face!;
  const uv = mesh.geometry.attributes.uv as BufferAttribute;
  const matrix = mesh.matrixWorld.clone();

  if (mesh instanceof BatchedMesh) {
    const instance = mesh.getMatrixAt(event.batchId!, new Matrix4());
    matrix.multiply(instance);
  }

  const [origin, first, second] = [a, b, c].map((vertex) =>
    mesh.getVertexPosition(vertex, new Vector3()).applyMatrix4(matrix),
  );
  const [uvOrigin, uvFirst, uvSecond] = [a, b, c].map((vertex) =>
    new Vector2().fromBufferAttribute(uv, vertex),
  );

  first.sub(origin);
  second.sub(origin);
  uvFirst.sub(uvOrigin);
  uvSecond.sub(uvOrigin);

  const uvArea = uvFirst.cross(uvSecond);

  if (uvArea === 0) return null;

  // Negated since the texture moves against its offset
  return first
    .multiplyScalar(uvSecond.x)
    .addScaledVector(second, -uvFirst.x)
    .divideScalar(uvArea);
}
