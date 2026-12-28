export const DEFAULT_MAP_EXTENT = 300;
// Every minimap image of the game covers this far from the origin, whatever the
// playable area
export const MAP_MINIMAP_EXTENT = 300;
export const MAP_MINIMAP_FRAME = {
  centerX: 0,
  centerY: 0,
  size: 2 * MAP_MINIMAP_EXTENT,
};

export const MAP_TEXTURE_ANISOTROPY = 16;
export const MAP_TEXTURE_QUALITY = 95;

export const MAP_CAMERA_FOV = 45;
export const MAP_CAMERA_NEAR = 1;
export const MAP_CAMERA_FAR = 10000;

export const MAP_INSIDE_VEGETATION_FADE = 0.3;
export const MAP_GRASS_CHUNK_SIZE = 50;
// How far detail levels reach into each other, relative to their distances
export const MAP_LOD_OVERLAP = 0.05;
export const MAP_CULLING_CELL_SIZE = 50;
// Fewer of one geometry than this aren't worth a draw call of their own
export const MAP_INSTANCING_MIN_COUNT = 2 ** 4;

// Pixels along each side of a face
export const MAP_SKY_REFLECTION_SIZE = 2 ** 9;

export const MAP_GIZMO_MARGIN = 80;

export const MAP_SHADOW_MAP_SIZE = 4096;
export const MAP_SHADOW_BIAS = -0.0005;
export const MAP_SHADOW_EXTENT_SCALE = 1.2;
export const MAP_SHADOW_FAR_SCALE = 6;
export const MAP_SUN_DISTANCE_SCALE = 3;
export const MAP_DEFAULT_SUN_DIRECTION = [0.5, 0.5, 0.707];
