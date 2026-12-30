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
// Of the distance to what the camera looks at, and of its height over the
// ground, which has to stay in view
export const MAP_CAMERA_NEAR_DISTANCE_SCALE = 0.02;
export const MAP_CAMERA_NEAR_HEIGHT_SCALE = 0.5;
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

// Enough for every texel of the game's cubemaps, 256 pixels along each side
export const MAP_ENVIRONMENT_WIDTH = 2 ** 10;
export const MAP_ENVIRONMENT_HEIGHT = 2 ** 9;

// The game doubles colors as they are stored, which is about this much in linear
// space
export const MAP_STORED_DOUBLE = 2 ** 2.2;
// Doubled by the game, and divided by pi by three
export const MAP_LIGHTMAP_INTENSITY = MAP_STORED_DOUBLE * Math.PI;

// Of linear Rec. 709 colors
export const LUMINANCE_COEFFICIENTS = [0.2126, 0.7152, 0.0722];

export const MAP_TERRAIN_TILE_COUNT = 4;

export const MAP_SHADOW_MAP_SIZE = 4096;
// Meters. Shadows come off their casters by this much.
export const MAP_SHADOW_BIAS = 0.05;
// Meters, about a texel of the shadow map
export const MAP_SHADOW_NORMAL_BIAS = 0.2;
export const MAP_SHADOW_NEAR = 1;
export const MAP_SHADOW_FAR_SCALE = 6;
// Around the shadows' casters, for the blur of their edges and leaves in the wind
export const MAP_SHADOW_REACH_MARGIN = 2;
export const MAP_SUN_DISTANCE_SCALE = 3;
// Linear fog can't be turned off, only pushed this many times further
export const MAP_FOG_MIN_STRENGTH = 0.001;
