export const TANKOPEDIA_PERSISTENCE = "tankopedia-5";

export enum TankopediaSandboxTab {
  Model = "model",
  DynamicArmor = "dynamic-armor",
  StaticArmor = "static-armor",
  Modules = "modules",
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
