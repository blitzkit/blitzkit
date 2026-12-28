import { degToRad } from "three/src/math/MathUtils.js";

export const FOV = 20;

export const INITIAL_CAMERA_R = 15;
export const INITIAL_CAMERA_PHI = degToRad(90 - 10);
export const INITIAL_CAMERA_THETA = degToRad(180 + 15);

export const CAMERA_SWING_VERTICAL_AMPLITUDE = degToRad(5);
export const CAMERA_SWING_VERTICAL_FREQUENCY = Math.E ** -6;
export const CAMERA_SWING_HORIZONTAL_AMPLITUDE = degToRad(30);
export const CAMERA_SWING_HORIZONTAL_FREQUENCY = Math.E ** -5;

export const MIN_CAMERA_R = 5;
export const MAX_CAMERA_R = 40;
export const CAMERA_PHI_EPSILON = 2 ** -20;

// Keeps the near plane from cutting into the ground
export const CAMERA_GROUND_CLEARANCE = 2;
export const CAMERA_GROUND_ITERATIONS = 8;

// Pixels that double the distance
export const CAMERA_DRAG_DOLLY_DISTANCE = 200;
export const CAMERA_WHEEL_DOLLY_DISTANCE = 500;
