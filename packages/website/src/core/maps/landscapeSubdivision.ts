import { times } from "lodash-es";
import {
  Box3,
  MathUtils,
  Vector3,
  type PerspectiveCamera,
  type Vector3Like,
} from "three";
import {
  LANDSCAPE_PATCH_SIZE_QUADS,
  LANDSCAPE_SUBDIVISION_METRICS,
} from "../../config/mapLandscape";
import type { Heightfield } from "./heightfield";

export interface LandscapePatch {
  level: number;
  x: number;
  y: number;
  // 1 shows the patch's own heights, 0 those of the level above
  morph: number;
  // In the terrain's space, along with those of every finer patch in it
  bounds: Box3;
}

interface PatchQuad extends LandscapePatch {
  center: Vector3;
  radius: number;
  maxError: number;
  positionOfMaxError: Vector3;
  // The last subdivision that stopped at it
  terminatedIn: number;
}

const METRICS = LANDSCAPE_SUBDIVISION_METRICS;

// Ports the client's class of the same name: a quadtree over the heightmap
// whose patches split until what they get wrong is too small to see. Those out
// of view are left to the landscape to cull, since the ones in view still fit
// themselves to them.
export class LandscapeSubdivision {
  readonly levelCount: number;

  // Of the last subdivision
  readonly patches: LandscapePatch[] = [];

  private levels: PatchQuad[][];
  private subdivision = 0;
  private cameraPosition = new Vector3();
  private tanFovY = 0;
  private maxHeightError = 0;
  private maxPatchRadiusError = 0;
  private maxAbsoluteHeightError = 0;

  constructor(private heightfield: Heightfield) {
    this.levelCount =
      Math.log2(heightfield.size / LANDSCAPE_PATCH_SIZE_QUADS) + 1;

    if (!Number.isInteger(this.levelCount)) {
      throw new Error(`Unexpected heightmap size ${heightfield.size}`);
    }

    this.levels = times(this.levelCount, () => []);
    this.buildPatch(0, 0, 0);
  }

  // The camera's position is in the terrain's space
  subdivide(position: Vector3Like, camera: PerspectiveCamera) {
    const projection = camera.projectionMatrix.elements;
    const fov = MathUtils.radToDeg(2 * Math.atan(1 / projection[0]));
    const fovLerp = MathUtils.clamp(
      (fov - METRICS.zoomFov) / (METRICS.normalFov - METRICS.zoomFov),
      0,
      1,
    );

    this.cameraPosition.copy(position);
    this.tanFovY = 1 / projection[5];
    this.maxHeightError = MathUtils.lerp(
      METRICS.zoomMaxHeightError,
      METRICS.normalMaxHeightError,
      fovLerp,
    );
    this.maxPatchRadiusError = MathUtils.lerp(
      METRICS.zoomMaxPatchRadiusError,
      METRICS.normalMaxPatchRadiusError,
      fovLerp,
    );
    this.maxAbsoluteHeightError = MathUtils.lerp(
      METRICS.zoomMaxAbsoluteHeightError,
      METRICS.normalMaxAbsoluteHeightError,
      fovLerp,
    );

    this.patches.length = 0;
    this.subdivision++;
    this.subdividePatch(0, 0, 0, this.maxHeightError, this.maxPatchRadiusError);
  }

  // The patch covering the given spot of a level, unless finer ones do or it is
  // off the map
  terminatedPatch(level: number, x: number, y: number) {
    const levelSize = 2 ** level;

    if (x < 0 || y < 0 || x >= levelSize || y >= levelSize) return null;

    for (let up = 0; up <= level; up++) {
      const patch = this.patchAt(level - up, x >> up, y >> up);

      if (patch.terminatedIn === this.subdivision) return patch;
    }

    return null;
  }

  private patchAt(level: number, x: number, y: number) {
    return this.levels[level][y * 2 ** level + x];
  }

  private point(column: number, row: number, target: Vector3) {
    const { size, bounds, heights } = this.heightfield;
    const last = size - 1;
    const clampedColumn = Math.min(column, last);
    const clampedRow = Math.min(row, last);

    return target.set(
      MathUtils.lerp(bounds.min.x, bounds.max.x, clampedColumn / last),
      MathUtils.lerp(bounds.min.y, bounds.max.y, clampedRow / last),
      heights[clampedRow * size + clampedColumn],
    );
  }

  private buildPatch(level: number, x: number, y: number) {
    const patchSize = this.heightfield.size >> level;
    const step = patchSize / LANDSCAPE_PATCH_SIZE_QUADS;
    const half = step / 2;
    const startColumn = x * patchSize;
    const startRow = y * patchSize;
    const endColumn = startColumn + patchSize;
    const endRow = startRow + patchSize;
    const isFinest = level === this.levelCount - 1;

    const patch: PatchQuad = {
      level,
      x,
      y,
      morph: 1,
      bounds: new Box3(),
      center: new Vector3(),
      radius: 0,
      maxError: 0,
      positionOfMaxError: new Vector3(),
      terminatedIn: 0,
    };
    const p00 = new Vector3();
    const p10 = new Vector3();
    const p01 = new Vector3();
    const p11 = new Vector3();
    const accurate = new Vector3();

    const compare = (column: number, row: number, averaged: number) => {
      this.point(column, row, accurate);

      const error = Math.abs(accurate.z - averaged);

      if (error <= patch.maxError) return;

      patch.maxError = error;
      patch.positionOfMaxError.copy(accurate);
    };

    for (let row = startRow; row < endRow; row += step) {
      for (let column = startColumn; column < endColumn; column += step) {
        this.point(column, row, p00);
        this.point(column + step, row, p10);
        this.point(column, row + step, p01);
        this.point(column + step, row + step, p11);

        patch.bounds
          .expandByPoint(p00)
          .expandByPoint(p10)
          .expandByPoint(p01)
          .expandByPoint(p11);

        if (isFinest) continue;

        // What the next level would add: the middles of the edges and the
        // diagonal
        compare(column + half, row, (p00.z + p10.z) / 2);
        compare(column, row + half, (p00.z + p01.z) / 2);
        compare(column + half, row + half, (p00.z + p11.z) / 2);
        compare(column + step, row + half, (p10.z + p11.z) / 2);
        compare(column + half, row + step, (p01.z + p11.z) / 2);
      }
    }

    if (!isFinest) {
      for (const child of times(4)) {
        const built = this.buildPatch(
          level + 1,
          x * 2 + (child & 1),
          y * 2 + (child >> 1),
        );

        patch.bounds.union(built.bounds);

        if (built.maxError > patch.maxError) {
          patch.maxError = built.maxError;
          patch.positionOfMaxError.copy(built.positionOfMaxError);
        }
      }
    }

    patch.bounds.getCenter(patch.center);
    patch.radius = patch.center.distanceTo(patch.bounds.max);
    this.levels[level][y * 2 ** level + x] = patch;

    return patch;
  }

  private subdividePatch(
    level: number,
    x: number,
    y: number,
    parentHeightError: number,
    parentRadiusError: number,
  ) {
    const patch = this.patchAt(level, x, y);
    const heightError =
      patch.maxError /
      (this.cameraPosition.distanceTo(patch.positionOfMaxError) * this.tanFovY);
    const radiusError =
      patch.radius /
      (this.cameraPosition.distanceTo(patch.center) * this.tanFovY);

    if (
      level < this.levelCount - 1 &&
      (this.maxPatchRadiusError <= radiusError ||
        this.maxHeightError <= heightError ||
        this.maxAbsoluteHeightError < patch.maxError)
    ) {
      for (let child = 0; child < 4; child++) {
        this.subdividePatch(
          level + 1,
          x * 2 + (child & 1),
          y * 2 + (child >> 1),
          heightError,
          radiusError,
        );
      }

      return;
    }

    // How far the parent was past splitting, and how far this is from it
    const parentExcess =
      Math.max(
        1,
        parentRadiusError / this.maxPatchRadiusError,
        parentHeightError / this.maxHeightError,
      ) - 1;
    const slack =
      1 -
      Math.min(
        1,
        Math.max(
          radiusError / this.maxPatchRadiusError,
          heightError / this.maxHeightError,
        ),
      );

    patch.morph = slack === 0 ? 1 : 1 - slack / (parentExcess + slack);
    patch.terminatedIn = this.subdivision;
    this.patches.push(patch);
  }
}
