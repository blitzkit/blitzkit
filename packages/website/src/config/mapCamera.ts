// Of the overview, for maps without an encounter flag to start at
export const MAP_INITIAL_PHI = 0.6;
export const MAP_FLAG_PHI = 1.3;
export const MAP_FLAG_R = 50;

export const MAP_MIN_CAMERA_R = 6;
// Relative to the map's size
export const MAP_MAX_CAMERA_R_SCALE = 2;

// Seconds the camera takes to line up with the 2D map
export const MAP_FLIGHT_DURATION = 1;
// Seconds; matches the opacity transition of MapSandboxTopDown
export const MAP_FLIGHT_FADE_DURATION = 0.5;
export const MAP_FLIGHT_MAX_DELTA = 2 ** -5;
// Narrow enough to pass for the 2D map's orthographic render
export const MAP_FLIGHT_FOV = 10;
// Zooms closer to 1 than this count as not zooming
export const MAP_FLIGHT_ZOOM_EPSILON = 2 ** -10;

// Relative to the 2D map fitting the screen
export const MAP_BOARD_MAX_SCALE = 8;
// The side of the 2D map before it is zoomed, as CSS in the sandbox's container
export const MAP_BOARD_LENGTH = "min(100cqw, 100cqh)";
