import {
  BufferAttribute,
  DataTexture,
  DynamicDrawUsage,
  FloatType,
  Frustum,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  RedFormat,
  Sphere,
  Vector2,
  Vector3,
  type Object3D,
  type PerspectiveCamera,
} from "three";
import { LANDSCAPE_PATCH_SIZE_QUADS } from "../../config/mapLandscape";
import { MapRenderOrder } from "../../types/mapRenderOrder";
import { findTerrain, readHeightfield } from "./heightfield";
import { LandscapeSubdivision } from "./landscapeSubdivision";
import { cloneSharingUniforms } from "./materials/cloneSharingUniforms";
import type { PatchedStandardMaterial } from "./materials/patchedStandard";

export interface Landscape {
  update(camera: PerspectiveCamera): void;
  dispose(): void;
}

const QUADS = LANDSCAPE_PATCH_SIZE_QUADS;

const cameraPosition = new Vector3();
const worldToTerrain = new Matrix4();
const terrainToClip = new Matrix4();
const frustum = new Frustum();

// In the order of the edge masks
const NEIGHBOR_OFFSETS = [
  [-1, 0],
  [0, -1],
  [1, 0],
  [0, 1],
];

function createPatchGeometry(capacity: number) {
  const geometry = new InstancedBufferGeometry();
  const side = QUADS + 1;
  const positions = new Float32Array(side ** 2 * 3);
  // Which way, and how far from a corner, vertices slide along their edge to
  // land on those of a coarser neighbor
  const edgeShifts = new Float32Array(side ** 2 * 3);
  // Left, bottom, right and top
  const edgeMasks = new Float32Array(side ** 2 * 4);
  const indices: number[] = [];

  for (let y = 0; y < side; y++) {
    for (let x = 0; x < side; x++) {
      const index = y * side + x;
      const isInnerX = x > 0 && x < QUADS;
      const isInnerY = y > 0 && y < QUADS;

      positions.set([x, y, 0], index * 3);

      if (x === 0 && isInnerY) {
        edgeShifts.set([0, -1, y], index * 3);
        edgeMasks.set([1, 0, 0, 0], index * 4);
      } else if (y === 0 && isInnerX) {
        edgeShifts.set([-1, 0, x], index * 3);
        edgeMasks.set([0, 1, 0, 0], index * 4);
      } else if (x === QUADS && isInnerY) {
        edgeShifts.set([0, 1, QUADS - y], index * 3);
        edgeMasks.set([0, 0, 1, 0], index * 4);
      } else if (y === QUADS && isInnerX) {
        edgeShifts.set([1, 0, QUADS - x], index * 3);
        edgeMasks.set([0, 0, 0, 1], index * 4);
      }

      if (x === QUADS || y === QUADS) continue;

      const right = index + 1;
      const up = index + side;
      const opposite = up + 1;

      indices.push(index, right, opposite, index, opposite, up);
    }
  }

  geometry.setIndex(indices);
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  geometry.setAttribute("edgeShift", new BufferAttribute(edgeShifts, 3));
  geometry.setAttribute("edgeMask", new BufferAttribute(edgeMasks, 4));

  for (const name of ["patchInfo", "neighborLodOffsets", "neighborMorphs"]) {
    const attribute = new InstancedBufferAttribute(
      new Float32Array(capacity * 4),
      4,
    );

    attribute.setUsage(DynamicDrawUsage);
    geometry.setAttribute(name, attribute);
  }

  return geometry;
}

// Draws the terrain the way the client does in its morphing mode, as instances
// of one patch that read their heights from a texture. The full mesh stays in
// the scene, undrawn, for raycasts.
export function createLandscape(scene: Object3D) {
  const terrain = findTerrain(scene);

  if (terrain === null) return null;

  const heightfield = readHeightfield(terrain);
  const { size, bounds, heights } = heightfield;
  const subdivision = new LandscapeSubdivision(heightfield);
  const { levelCount } = subdivision;
  const heightmap = new DataTexture(heights, size, size, RedFormat, FloatType);
  const source = terrain.material as PatchedStandardMaterial;
  const material = cloneSharingUniforms(source);
  const undrawn = new MeshBasicMaterial({ visible: false });
  const geometry = createPatchGeometry(4 ** (levelCount - 1));
  const landscape = new Mesh(geometry, material);

  const patchInfo = geometry.getAttribute("patchInfo");
  const lodOffsets = geometry.getAttribute("neighborLodOffsets");
  const morphs = geometry.getAttribute("neighborMorphs");
  const instanced = [
    patchInfo,
    lodOffsets,
    morphs,
  ] as InstancedBufferAttribute[];

  const lastPosition = new Vector3(Infinity, Infinity, Infinity);
  const lastProjection = new Matrix4();
  const lastTerrainToClip = new Matrix4();

  heightmap.needsUpdate = true;
  material.uniforms = {
    ...source.uniforms,

    heightmap: { value: heightmap },
    terrainMin: { value: new Vector2(bounds.min.x, bounds.min.y) },
    terrainMax: { value: new Vector2(bounds.max.x, bounds.max.y) },
  };
  material.defines = { ...source.defines, LANDSCAPE_PATCHES: "" };

  geometry.boundingBox = bounds.clone();
  geometry.boundingSphere = bounds.getBoundingSphere(new Sphere());
  geometry.instanceCount = 0;
  landscape.frustumCulled = false;
  landscape.receiveShadow = terrain.receiveShadow;
  landscape.renderOrder = MapRenderOrder.Terrain;
  landscape.raycast = () => {};
  terrain.material = undrawn;
  terrain.add(landscape);

  return {
    update(camera) {
      camera
        .getWorldPosition(cameraPosition)
        .applyMatrix4(worldToTerrain.copy(terrain.matrixWorld).invert());

      terrainToClip
        .multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
        .multiply(terrain.matrixWorld);

      if (terrainToClip.equals(lastTerrainToClip)) return;

      if (
        !cameraPosition.equals(lastPosition) ||
        !camera.projectionMatrix.equals(lastProjection)
      ) {
        subdivision.subdivide(cameraPosition, camera);
      }

      lastPosition.copy(cameraPosition);
      lastProjection.copy(camera.projectionMatrix);
      lastTerrainToClip.copy(terrainToClip);
      frustum.setFromProjectionMatrix(
        terrainToClip,
        camera.coordinateSystem,
        camera.reversedDepth,
      );

      let count = 0;

      for (const patch of subdivision.patches) {
        if (!frustum.intersectsBox(patch.bounds)) continue;

        const spacing = 2 ** (levelCount - 1 - patch.level);

        patchInfo.setXYZW(count, patch.x, patch.y, spacing, patch.morph);

        for (let edge = 0; edge < NEIGHBOR_OFFSETS.length; edge++) {
          const neighbor = subdivision.terminatedPatch(
            patch.level,
            patch.x + NEIGHBOR_OFFSETS[edge][0],
            patch.y + NEIGHBOR_OFFSETS[edge][1],
          );
          let offset = 0;
          let edgeMorph = patch.morph;

          // Finer neighbors fit themselves to this one
          if (neighbor !== null) {
            offset = patch.level - neighbor.level;
            edgeMorph =
              offset > 0
                ? neighbor.morph
                : Math.min(neighbor.morph, patch.morph);
          }

          lodOffsets.setComponent(count, edge, offset);
          morphs.setComponent(count, edge, edgeMorph);
        }

        count++;
      }

      for (const attribute of instanced) {
        attribute.clearUpdateRanges();
        attribute.addUpdateRange(0, count * attribute.itemSize);
        attribute.needsUpdate = true;
      }

      geometry.instanceCount = count;
    },

    dispose() {
      landscape.removeFromParent();
      terrain.material = source;
      geometry.dispose();
      material.dispose();
      undrawn.dispose();
      heightmap.dispose();
    },
  } satisfies Landscape;
}
