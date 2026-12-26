import { clamp, times } from "lodash-es";
import { Box3, Mesh, Vector3, type Object3D } from "three";
import { lerp } from "three/src/math/MathUtils.js";
import {
  TRACK_PROFILE_STEP,
  TRACK_PROFILE_WINDOW,
} from "../../config/suspension";

function slide(values: number[], pick: (...values: number[]) => number) {
  return values.map((_, index) => {
    const window = values.slice(
      Math.max(0, index - TRACK_PROFILE_WINDOW),
      index + TRACK_PROFILE_WINDOW + 1,
    );

    return pick(...window);
  });
}

// How high the outer surface of a track runs along the tank
export class TrackProfile {
  private readonly heights: number[];
  private readonly min: number;

  constructor(track: Object3D) {
    const box = new Box3().setFromObject(track);
    const steps = Math.ceil((box.max.z - box.min.z) / TRACK_PROFILE_STEP);
    const heights = times(steps + 1, () => -Infinity);

    this.min = box.min.z;

    track.traverse((object) => {
      if (!(object instanceof Mesh)) return;

      const index = object.geometry.index!;
      const { position } = object.geometry.attributes;
      const from = new Vector3();
      const to = new Vector3();

      for (let corner = 0; corner < index.count; corner++) {
        const next = corner % 3 === 2 ? corner - 2 : corner + 1;

        from
          .fromBufferAttribute(position, index.getX(corner))
          .applyMatrix4(object.matrixWorld);
        to.fromBufferAttribute(position, index.getX(next)).applyMatrix4(
          object.matrixWorld,
        );

        const start = (Math.min(from.z, to.z) - this.min) / TRACK_PROFILE_STEP;
        const end = (Math.max(from.z, to.z) - this.min) / TRACK_PROFILE_STEP;

        for (let step = Math.ceil(start); step <= end; step++) {
          const z = this.min + step * TRACK_PROFILE_STEP;
          let height = Math.max(from.y, to.y);

          if (from.z !== to.z) {
            height = lerp(from.y, to.y, (z - from.z) / (to.z - from.z));
          }

          heights[step] = Math.max(heights[step], height);
        }
      }
    });

    this.heights = slide(slide(heights, Math.max), Math.min);
  }

  // Meters toward the front of the tank, which the model has along -Z
  heightAt(position: number) {
    const step = (-position - this.min) / TRACK_PROFILE_STEP;
    const index = clamp(Math.floor(step), 0, this.heights.length - 2);

    return lerp(this.heights[index], this.heights[index + 1], step - index);
  }
}
