export enum TankopediaDisplay {
  Model,
  DynamicArmor,
  StaticArmor,
}

export enum TankopediaGraphics {
  Low = "low",
  Medium = "medium",
  High = "high",
}

export enum TankopediaHighlightMode {
  Classic = "classic",
  Contrast = "contrast",
  Advanced = "advanced",
}

export const TANKOPEDIA_HIGHLIGHT_MODES = [
  TankopediaHighlightMode.Classic,
  TankopediaHighlightMode.Contrast,
  TankopediaHighlightMode.Advanced,
];

export const TANKOPEDIA_GRAPHICS = [
  TankopediaGraphics.High,
  TankopediaGraphics.Medium,
  TankopediaGraphics.Low,
];
