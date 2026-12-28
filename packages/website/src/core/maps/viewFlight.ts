import { normalizeAngleRad } from "@blitzkit/core";
import { Vector3, type PerspectiveCamera } from "three";
import {
  clamp,
  degToRad,
  lerp,
  radToDeg,
  smootherstep,
} from "three/src/math/MathUtils.js";
import {
  MAP_FLIGHT_DURATION,
  MAP_FLIGHT_FADE_DURATION,
  MAP_FLIGHT_FOV,
  MAP_FLIGHT_MAX_DELTA,
  MAP_FLIGHT_ZOOM_EPSILON,
} from "../../config/mapCamera";
import {
  DEFAULT_MAP_EXTENT,
  MAP_CAMERA_FAR,
  MAP_CAMERA_FOV,
  MAP_CAMERA_NEAR,
} from "../../config/maps";
import { MapView, MapViewStage } from "../../stores/maps";
import type { Orbit } from "../../types/orbit";
import { reducesMotion } from "../blitzkit/reducesMotion";
import { placeOrbitCamera } from "../three/placeOrbitCamera";
import { minimapFrame } from "./minimapFrame";

const TOTAL_DURATION = MAP_FLIGHT_DURATION + MAP_FLIGHT_FADE_DURATION;
const HOME_SLOPE = Math.tan(degToRad(MAP_CAMERA_FOV) / 2);
const FLIGHT_SLOPE = Math.tan(degToRad(MAP_FLIGHT_FOV) / 2);

const alignedCenter = new Vector3();
const center = new Vector3();

// Moves the camera between the user's orbit and the pose that lines the scene
// up with the 2D map, then holds it there while the 2D map fades over it. It
// runs along a single timeline, so it can turn around at any point.
export class MapViewFlight {
  // Stands in until the map has loaded
  frame = minimapFrame([
    -DEFAULT_MAP_EXTENT,
    -DEFAULT_MAP_EXTENT,
    DEFAULT_MAP_EXTENT,
    DEFAULT_MAP_EXTENT,
  ]);

  // 0 at the user's orbit, 1 when lined up
  progress = 0;

  private time = 0;
  private alignedFov = MAP_FLIGHT_FOV;

  get stage() {
    if (this.time === 0) return MapViewStage.Map;
    if (this.time < MAP_FLIGHT_DURATION) return MapViewStage.Flight;
    if (this.time < TOTAL_DURATION) return MapViewStage.Fade;

    return MapViewStage.Minimap;
  }

  private get fov() {
    return lerp(MAP_CAMERA_FOV, this.alignedFov, this.progress);
  }

  private get slope() {
    return Math.tan(degToRad(this.fov) / 2);
  }

  // Undoes the distance the narrow field of view adds, and brings in the full
  // detail the 2D map is rendered with
  get detailDistanceScale() {
    return (1 - this.progress) * (this.slope / HOME_SLOPE);
  }

  // Returns whether the camera has to be placed
  update(view: MapView, delta: number) {
    const previous = this.time;
    let step = Math.min(delta, MAP_FLIGHT_MAX_DELTA);

    if (reducesMotion()) step = TOTAL_DURATION;
    if (view === MapView.Map) step *= -1;

    this.time = clamp(this.time + step, 0, TOTAL_DURATION);
    this.progress = smootherstep(this.time, 0, MAP_FLIGHT_DURATION);

    return previous !== 0 || this.time !== 0;
  }

  place(
    camera: PerspectiveCamera,
    orbit: Orbit,
    ground: number,
    canvas: DOMRect,
    board: HTMLElement,
  ) {
    const boardRect = board.getBoundingClientRect();
    const boardScale = boardRect.width / board.offsetWidth;
    const unitsPerPixel = this.frame.size / boardRect.width;
    const offsetX =
      boardRect.left + boardRect.width / 2 - (canvas.left + canvas.width / 2);
    const offsetY =
      boardRect.top + boardRect.height / 2 - (canvas.top + canvas.height / 2);

    // Zooming in by moving closer would bring back the perspective that tall
    // terrain drifts off the 2D map with, so the view narrows instead
    this.alignedFov = radToDeg(2 * Math.atan(FLIGHT_SLOPE / boardScale));

    alignedCenter.set(
      this.frame.centerX - offsetX * unitsPerPixel,
      ground,
      -this.frame.centerY - offsetY * unitsPerPixel,
    );

    // Half the height in view at the center, whatever the field of view
    const reach = orbit.r * HOME_SLOPE;
    const zoom = (canvas.height * unitsPerPixel) / 2 / reach;
    const zoomed = zoom ** this.progress;

    // Moves the center in step with the zoom, or it would race across the
    // screen while still close to the ground
    let shift = this.progress;

    if (Math.abs(zoom - 1) > MAP_FLIGHT_ZOOM_EPSILON)
      shift = (zoomed - 1) / (zoom - 1);

    const slope = this.slope;
    const pullback = HOME_SLOPE / slope;
    const distance = (reach * zoomed) / slope;
    const theta = normalizeAngleRad(orbit.angles.theta);

    center.lerpVectors(orbit.center, alignedCenter, shift);
    placeOrbitCamera(
      camera,
      center,
      distance,
      orbit.angles.phi * (1 - this.progress),
      theta * (1 - this.progress),
    );

    camera.fov = this.fov;
    // Depth loses precision with the square of the distance. Close-ups pull back
    // far more than they are away, which would clip the ground
    camera.near = Math.min(MAP_CAMERA_NEAR * pullback ** 2, distance / 2);
    camera.far = MAP_CAMERA_FAR * pullback;
    camera.updateProjectionMatrix();
  }
}
