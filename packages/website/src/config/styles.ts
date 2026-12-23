// in rem
export const SPACES = [
  2 ** -4,
  2 ** -3,
  2 ** -2,
  2 ** -1,
  2 ** 0,
  2 ** 1,
  2 ** 2,
  2 ** 3,
  2 ** 4,
  2 ** 5,
] as const;

// in rem
export const PAGE_PADDING = SPACES[4];

// in px
export const ROOT_FONT_SIZE = 16;

export const WEIGHTS = {
  light: 300,
  regular: 400,
  medium: 500,
  bold: 700,
  black: 900,
} as const;

// TODO: before shipping light mode, replace the :root.dark/:root.light classes
// with color-scheme on :root (light dark, or one scheme to force it) and write
// each scale once as light-dark(light, dark) in colorStyles.ts, dropping
// applyTheme in Preflight.astro. light-dark() takes colors only: move theme
// switches into the color (--shadow-subtle, Skeleton), and rework ToolBanner's
// invert filters or keep a data-theme attribute for them, since no selector
// matches the computed color-scheme
export const FORCE_DARK_MODE = true;

export const COLOR_SCALE_LENGTH = 12;

export const COLORS_ALPHA_ONLY = ["black", "white"] as const;
export type AlphaOnlyColor = (typeof COLORS_ALPHA_ONLY)[number];

export const COLOR_ALIASES = ["gray", "accent"] as const;
export type ColorAlias = (typeof COLOR_ALIASES)[number];

// Bright accents whose solid fill needs dark text
export const DARK_TEXT_COLORS = new Set([
  "gold",
  "bronze",
  "teal",
  "grass",
  "amber",
  "plum",
  "pink",
  "brown",
  "crimson",
  "jade",
  "tomato",
  "sky",
]);
