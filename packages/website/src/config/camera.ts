import { degToRad } from "three/src/math/MathUtils.js";

export const FOV = 20;

export const INITIAL_CAMERA_R = 15;
export const INITIAL_CAMERA_PHI = degToRad(90 - 10);
export const INITIAL_CAMERA_THETA = degToRad(180 + 15);

export const CAMERA_SWING_VERTICAL_AMPLITUDE = degToRad(5);
export const CAMERA_SWING_VERTICAL_FREQUENCY = Math.E ** -6;
export const CAMERA_SWING_HORIZONTAL_AMPLITUDE = degToRad(30);
export const CAMERA_SWING_HORIZONTAL_FREQUENCY = Math.E ** -5;

export const DRAG_RADIANS_PER_CANVAS_SPAN = Math.PI;
export const ZOOM_DOUBLINGS_PER_CANVAS_HEIGHT = 1;
