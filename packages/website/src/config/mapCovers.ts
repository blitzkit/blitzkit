// Relative to packages/website and packages/scripts alike
export const MAP_COVERS_DIRECTORY = "../../packages/website/src/media/maps";

// The game's battle loading art, resized
export const MAP_COVER_WIDTH = 1024;
export const MAP_COVER_ASPECT_RATIO = 3 / 4;

export enum MapCoverKind {
  TopDown = "top-down",
}

export enum MapCoverProjection {
  Perspective,
  Orthographic,
}

export interface MapCoverView {
  width: number;
  height: number;
  projection: MapCoverProjection;
  // From the target to the camera
  direction: number[];
  // In half widths of the playable area; unused by orthographic views
  distance: number;
  // Red lines along the edge of the playable area
  borders: boolean;
  // Cast shadows; from straight above they only streak over the terrain
  shadows: boolean;
}

export const MAP_COVER_VIEWS = new Map<MapCoverKind, MapCoverView>([
  [
    MapCoverKind.TopDown,
    {
      width: 1024,
      height: 1024,
      projection: MapCoverProjection.Orthographic,
      direction: [0, 1, 0],
      distance: 1,
      borders: true,
      shadows: false,
    },
  ],
]);

export const MAP_COVER_QUALITY = 80;
export const MAP_COVER_SUPERSAMPLING = 1.5;
export const MAP_COVER_SETTLE_FRAMES = 4;
export const MAP_COVER_TIME = 0;

export const MAP_COVER_CAMERA_FOV = 45;
export const MAP_COVER_ORTHOGRAPHIC_MARGIN = 1.04;
export const MAP_COVER_ORTHOGRAPHIC_HEIGHT = 2000;

export const MAP_COVER_BORDER_COLOR = 0xff3030;
export const MAP_COVER_BORDER_WIDTH = 5;

// A camera standing on the ground instead of orbiting the map
export interface MapCoverGroundCamera {
  // Where it stands and what it faces, in game units
  position: [x: number, y: number];
  lookAt: [x: number, y: number];
  // Above the ground, in meters
  height: number;
  fov: number;
  // How far from the top of the frame the horizon sits, 0.33 being a third
  horizon: number;
}

export interface MapCoverCamera {
  // Offset from the center of the playable area, in game units
  target?: [x: number, y: number, z: number];
  direction?: number[];
  distance?: number;
  ground?: MapCoverGroundCamera;
}

export const MAP_COVER_OVERRIDES = new Map<number, MapCoverCamera>();
