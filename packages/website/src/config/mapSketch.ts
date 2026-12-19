export enum MapSketchTool {
  Pen = "pen",
  Line = "line",
  Arrow = "arrow",
  Marker = "marker",
  Eraser = "eraser",
}

export const MAP_SKETCH_DRAWING_TOOLS = [
  MapSketchTool.Pen,
  MapSketchTool.Line,
  MapSketchTool.Arrow,
  MapSketchTool.Eraser,
];

export enum MapSketchMarker {
  Light = "light",
  Medium = "medium",
  Heavy = "heavy",
  TankDestroyer = "tank_destroyer",
}

export const MAP_SKETCH_MARKERS = [
  MapSketchMarker.Light,
  MapSketchMarker.Medium,
  MapSketchMarker.Heavy,
  MapSketchMarker.TankDestroyer,
];

// The battle HUD's minimap class icons, white for the client to tint by team
export const MAP_HUD_SPRITE_DIRECTORY = "Data/Gfx/UI/BattleScreenHUD";
export const MAP_SKETCH_MARKER_SPRITES = new Map<MapSketchMarker, string>([
  [MapSketchMarker.Light, "OTM_IconLight@2x"],
  [MapSketchMarker.Medium, "OTM_IconMedium@2x"],
  [MapSketchMarker.Heavy, "OTM_IconHeavy@2x"],
  [MapSketchMarker.TankDestroyer, "OTM_IconAtSPG@2x"],
]);

export enum MapSketchTeam {
  Green = "green",
  Red = "red",
}

// Fractions of the board's width, so a sketch scales with the minimap
export const MAP_SKETCH_SIZES = [0.003, 0.006, 0.012];
export const MAP_SKETCH_MARKER_SIZE = 0.025;
export const MAP_SKETCH_MARKER_MASK = "map-sketch-marker";
export const MAP_SKETCH_ARROW_HEAD = 5;
export const MAP_SKETCH_MIN_POINT_DISTANCE = 0.002;
export const MAP_SKETCH_ERASER_RADIUS = 0.014;
export const MAP_SKETCH_HISTORY_LIMIT = 300;

// Turns a size, a fraction of the board, into the dot that previews it
export const MAP_SKETCH_SIZE_PREVIEW_SCALE = 1200;

export enum MinimapSprite {
  Spawn = "spawn",
  BaseRing = "base_ring",
  BaseFlag = "base_flag",
}

export interface MinimapSpriteSource {
  name: string;
  frame: number;
}

// The battle HUD's own minimap sprites, white for the client to tint
export const MINIMAP_SPRITES = new Map<MinimapSprite, MinimapSpriteSource>([
  [MinimapSprite.Spawn, { name: "MinimapRespawn@2x", frame: 1 }],
  [MinimapSprite.BaseRing, { name: "capturebaseminimapicon@2x", frame: 0 }],
  [MinimapSprite.BaseFlag, { name: "capturebaseminimapicon@2x", frame: 1 }],
]);
