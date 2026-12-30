import { MapBaseOwner } from "../types/mapBaseOwner";

export const MAP_BASE_FLAG_PATH = "~res:/3d/Objects/base_flag/base_flag.sc2";
// The node of the flag's scene that the icon hangs from
export const MAP_BASE_ICON_NODE = "HP_gui";

export const MAP_BASE_LETTERS = "ABCD";

// The client's defaults
export const MAP_BASE_RADIUS = 25;
export const MAP_BASE_CIRCLE_SECTOR_COUNT = 60;
export const MAP_BASE_CIRCLE_MAX_HEIGHT = 10;
export const MAP_BASE_CIRCLE_MAX_DEPTH = 10;
export const MAP_BASE_CIRCLE_POINTS_TO_DISCARD_THRESHOLD = 1;

export const MAP_BASE_CIRCLE_HALF_WIDTH = 0.3;
export const MAP_BASE_CIRCLE_GROUND_DISTANCE = 0.1;
// How far the circle's middle is raised, eased between two distances from the
// camera
export const MAP_BASE_CIRCLE_VERTICAL_OFFSETS = [0.1, 0.3];
export const MAP_BASE_CIRCLE_VERTICAL_OFFSET_DISTANCES = [40, 100];

export const MAP_BASE_CIRCLE_COLORS = new Map([
  [MapBaseOwner.Neutral, [1, 1, 1]],
  [MapBaseOwner.Ally, [0, 1, 0]],
  [MapBaseOwner.Enemy, [1, 0, 0]],
]);

// The game's minimap is 252 wide and the icons on it 20
export const MAP_BASE_MINIMAP_ICON_SCALE = 20 / 252;
