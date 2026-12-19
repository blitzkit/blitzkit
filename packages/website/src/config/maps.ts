import { MOUSE } from "three";

export const MAX_RECENTLY_VIEWED_MAPS = 14;

export const DEFAULT_MAP_EXTENT = 300;

export const MAP_MAX_PIXEL_RATIO = 1.5;
export const MAP_FRAME_RATE = 60;

export const MAP_TEXTURE_ANISOTROPY = 16;
export const MAP_TEXTURE_QUALITY = 95;

export const MAP_CAMERA_FOV = 45;
export const MAP_CAMERA_NEAR = 1;
export const MAP_CAMERA_FAR = 10000;
export const MAP_INITIAL_CAMERA_HEIGHT = 1.15;
export const MAP_INITIAL_CAMERA_DISTANCE = 1.5;

export const MAP_INSIDE_VEGETATION_FADE = 0.3;

export const MAP_MOVE_SPEED = 12;
export const MAP_SPRINT_MULTIPLIER = 4;
export const MAP_PAN_DISTANCE_SCALE = 100;
export const MAP_MOVE_KEYS = ["KeyW", "KeyA", "KeyS", "KeyD", "KeyQ", "KeyE"];
export const MAP_TRACKED_KEYS = [...MAP_MOVE_KEYS, "ShiftLeft", "ShiftRight"];

export const MAP_LOOK_BUTTON = 2;
export const MAP_LOOK_SPEED = 0.0015;
export const MAP_LOOK_POLAR_LIMIT = 0.01;

export const MAP_ORBIT_SPEED = 0.5;
export const MAP_ZOOM_SPEED = 0.5;
export const MAP_PAN_SPEED = 0.5;
export const MAP_MIN_DISTANCE = 5;
export const MAP_MAX_DISTANCE = 3000;
export const MAP_MOUSE_BUTTONS = { LEFT: MOUSE.ROTATE, MIDDLE: MOUSE.DOLLY };

export const MAP_GIZMO_MARGIN = 80;
export const MAP_GIZMO_TURN_RATE = 2 * Math.PI;
export const MAP_GIZMO_MIN_POLAR_ANGLE = 0.001;
export const MAP_GIZMO_DONE_ANGLE = 0.001;

export const MAP_SHADOW_MAP_SIZE = 4096;
export const MAP_SHADOW_BIAS = -0.0005;
export const MAP_SHADOW_EXTENT_SCALE = 1.2;
export const MAP_SHADOW_FAR_SCALE = 6;
export const MAP_SUN_DISTANCE_SCALE = 3;
export const MAP_DEFAULT_SUN_DIRECTION = [0.5, 0.5, 0.707];

// Keys into strings.maps.inputs, for what has no key cap
export enum MapControlInput {
  LeftDrag = "left_drag",
  RightDrag = "right_drag",
  Scroll = "scroll",
  Gizmo = "gizmo",
}

// Keys into strings.maps.tips
export enum MapControlAction {
  Rotate = "rotate",
  LookAround = "look_around",
  Zoom = "zoom",
  Move = "move",
  DownUp = "down_up",
  Faster = "faster",
  SnapToAxis = "snap_to_axis",
}

export interface MapControlTip {
  // Keys that are the same in every language
  keys?: string[];
  input?: MapControlInput;
  action: MapControlAction;
}

export const MAP_CONTROL_TIPS: MapControlTip[] = [
  { input: MapControlInput.LeftDrag, action: MapControlAction.Rotate },
  { input: MapControlInput.RightDrag, action: MapControlAction.LookAround },
  { input: MapControlInput.Scroll, action: MapControlAction.Zoom },
  { keys: ["W", "A", "S", "D"], action: MapControlAction.Move },
  { keys: ["Q", "E"], action: MapControlAction.DownUp },
  { keys: ["Shift"], action: MapControlAction.Faster },
  { input: MapControlInput.Gizmo, action: MapControlAction.SnapToAxis },
];
