export const MAX_RECENTLY_VIEWED_MAPS = 14;

export const DEFAULT_MAP_EXTENT = 300;
// Every minimap image of the game covers this far from the origin, whatever the
// playable area
export const MAP_MINIMAP_EXTENT = 300;
export const MAP_MINIMAP_FRAME = {
  centerX: 0,
  centerY: 0,
  size: 2 * MAP_MINIMAP_EXTENT,
};

export const MAP_MAX_PIXEL_RATIO = 1.5;
export const MAP_MIN_PIXEL_RATIO = 0.5;
export const MAP_PIXEL_RATIO_STEP = 0.25;
// frames per second the render resolution tries to stay between; it drops
// under the first and recovers over the second
export const MAP_QUALITY_BOUNDS: [number, number] = [45, 58];
export const MAP_FRAME_RATE = 60;

export const MAP_TEXTURE_ANISOTROPY = 16;
export const MAP_TEXTURE_QUALITY = 95;

export const MAP_CAMERA_FOV = 45;
export const MAP_CAMERA_NEAR = 1;
export const MAP_CAMERA_FAR = 10000;

export const MAP_INSIDE_VEGETATION_FADE = 0.3;
export const MAP_GRASS_CHUNK_SIZE = 50;
// How far detail levels reach into each other, relative to their distances
export const MAP_LOD_OVERLAP = 0.05;

export const MAP_GIZMO_MARGIN = 80;

export const MAP_SHADOW_MAP_SIZE = 4096;
export const MAP_SHADOW_BIAS = -0.0005;
export const MAP_SHADOW_EXTENT_SCALE = 1.2;
export const MAP_SHADOW_FAR_SCALE = 6;
export const MAP_SUN_DISTANCE_SCALE = 3;
export const MAP_DEFAULT_SUN_DIRECTION = [0.5, 0.5, 0.707];
