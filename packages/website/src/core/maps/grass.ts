import { groupBy, range } from "lodash-es";
import {
  InstancedMesh,
  Matrix4,
  Sphere,
  Vector3,
  type Camera,
  type Object3D,
  type ShaderMaterial,
} from "three";
import { MAP_GRASS_CHUNK_SIZE } from "../../config/maps";

export interface MapGrass {
  update(camera: Camera): void;
  dispose(): void;
}

const matrix = new Matrix4();
const cameraPosition = new Vector3();
const direction = new Vector3();
const biasedPosition = new Vector3();
const sphere = new Sphere();

function createChunk(source: InstancedMesh, indices: number[]) {
  const chunk = new InstancedMesh(
    source.geometry,
    source.material,
    indices.length,
  );

  indices.forEach((sourceIndex, index) => {
    source.getMatrixAt(sourceIndex, matrix);
    chunk.setMatrixAt(index, matrix);
  });

  chunk.computeBoundingSphere();
  chunk.receiveShadow = source.receiveShadow;
  chunk.castShadow = source.castShadow;
  chunk.userData.reflect = source.userData.reflect;

  return chunk;
}

// The shader shrinks the grass past its visibility distance to nothing, but
// only once all of it has gone through the GPU, so whole chunks are skipped
// before that
export function createGrassChunks(scene: Object3D) {
  const sources: InstancedMesh[] = [];
  const counts = new Map<InstancedMesh, number>();
  const chunks: InstancedMesh[] = [];

  scene.traverse((object) => {
    if (object instanceof InstancedMesh && object.userData.grass) {
      sources.push(object);
    }
  });

  for (const source of sources) {
    const cells = groupBy(range(source.count), (index) => {
      source.getMatrixAt(index, matrix);

      const column = Math.floor(matrix.elements[12] / MAP_GRASS_CHUNK_SIZE);
      const row = Math.floor(matrix.elements[13] / MAP_GRASS_CHUNK_SIZE);

      return `${column}-${row}`;
    });

    for (const indices of Object.values(cells)) {
      const chunk = createChunk(source, indices);

      source.add(chunk);
      chunks.push(chunk);
    }

    // It stays as the parent, so hiding it hides its chunks
    counts.set(source, source.count);
    source.count = 0;
  }

  return {
    update(camera) {
      camera.getWorldPosition(cameraPosition);
      camera.getWorldDirection(direction).setY(0).normalize();

      for (const chunk of chunks) {
        const { uniforms } = chunk.material as ShaderMaterial;

        // Like the client, measures from a point ahead of the camera
        biasedPosition
          .copy(cameraPosition)
          .addScaledVector(direction, uniforms.cameraBias.value);
        uniforms.grassCenter.value.copy(biasedPosition);
        sphere.copy(chunk.boundingSphere!).applyMatrix4(chunk.matrixWorld);
        chunk.visible =
          sphere.distanceToPoint(biasedPosition) ** 2 <=
          uniforms.visibilityDistance.value.x;
      }
    },

    dispose() {
      for (const chunk of chunks) {
        chunk.removeFromParent();
        chunk.dispose();
      }

      for (const [source, count] of counts) source.count = count;
    },
  } satisfies MapGrass;
}
