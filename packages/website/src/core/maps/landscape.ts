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
  type Box3,
  type Object3D,
  type PerspectiveCamera,
} from "three";
import { LANDSCAPE_PATCH_SIZE_QUADS } from "../../config/mapLandscape";
import { MapRenderOrder } from "../../types/mapRenderOrder";
import { findTerrain, readHeightfield } from "./heightfield";
import {
  LandscapeSubdivision,
  type LandscapePatch,
} from "./landscapeSubdivision";
import { cloneSharingUniforms } from "./materials/cloneSharingUniforms";
import type { PatchedStandardMaterial } from "./materials/patchedStandard";
import type { ShadowReach } from "./shadowReach";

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

// The patches that one draw call covers
class PatchBatch {
  readonly mesh: Mesh<InstancedBufferGeometry, PatchedStandardMaterial>;

  private count = 0;
  private info: InstancedBufferAttribute;
  private lodOffsets: InstancedBufferAttribute;
  private morphs: InstancedBufferAttribute;

  constructor(
    capacity: number,
    bounds: Box3,
    material: PatchedStandardMaterial,
    receiveShadow: boolean,
  ) {
    const geometry = createPatchGeometry(capacity);

    this.info = geometry.getAttribute("patchInfo") as InstancedBufferAttribute;
    this.lodOffsets = geometry.getAttribute(
      "neighborLodOffsets",
    ) as InstancedBufferAttribute;
    this.morphs = geometry.getAttribute(
      "neighborMorphs",
    ) as InstancedBufferAttribute;

    geometry.boundingBox = bounds.clone();
    geometry.boundingSphere = bounds.getBoundingSphere(new Sphere());
    geometry.instanceCount = 0;

    this.mesh = new Mesh(geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.receiveShadow = receiveShadow;
    this.mesh.renderOrder = MapRenderOrder.Terrain;
    this.mesh.raycast = () => {};
  }

  clear() {
    this.count = 0;
  }

  add(patch: LandscapePatch, subdivision: LandscapeSubdivision) {
    const { count } = this;
    const spacing = 2 ** (subdivision.levelCount - 1 - patch.level);

    this.info.setXYZW(count, patch.x, patch.y, spacing, patch.morph);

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
          offset > 0 ? neighbor.morph : Math.min(neighbor.morph, patch.morph);
      }

      this.lodOffsets.setComponent(count, edge, offset);
      this.morphs.setComponent(count, edge, edgeMorph);
    }

    this.count++;
  }

  flush() {
    for (const attribute of [this.info, this.lodOffsets, this.morphs]) {
      attribute.clearUpdateRanges();
      attribute.addUpdateRange(0, this.count * attribute.itemSize);
      attribute.needsUpdate = true;
    }

    this.mesh.geometry.instanceCount = this.count;
    this.mesh.visible = this.count > 0;
  }

  dispose() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
  }
}

// Draws the terrain the way the client does in its morphing mode, as instances
// of one patch that read their heights from a texture. The full mesh stays in
// the scene, undrawn, for raycasts.
export function createLandscape(scene: Object3D, shadowReach: ShadowReach) {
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
  const capacity = 4 ** (levelCount - 1);
  const shaded = new PatchBatch(capacity, bounds, material, true);
  const unshaded = new PatchBatch(capacity, bounds, material, false);
  const batches = [shaded, unshaded];
  // Whether a shadow can fall on them
  const reached = new Map<LandscapePatch, boolean>();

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

  terrain.material = undrawn;

  for (const batch of batches) terrain.add(batch.mesh);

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

      for (const batch of batches) batch.clear();

      for (const patch of subdivision.patches) {
        if (!frustum.intersectsBox(patch.bounds)) continue;

        if (!reached.has(patch)) {
          reached.set(patch, shadowReach.reaches(terrain, patch.bounds));
        }

        (reached.get(patch)! ? shaded : unshaded).add(patch, subdivision);
      }

      for (const batch of batches) batch.flush();
    },

    dispose() {
      for (const batch of batches) batch.dispose();

      terrain.material = source;
      material.dispose();
      undrawn.dispose();
      heightmap.dispose();
    },
  } satisfies Landscape;
}
