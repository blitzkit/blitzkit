export const OPEN_GRAPH_WIDTH = 1200;
export const OPEN_GRAPH_HEIGHT = 630;

// the game's big icon, fitted inside this box
export const OPEN_GRAPH_TANK_ICON_WIDTH = 600;
export const OPEN_GRAPH_TANK_ICON_HEIGHT = 400;

// satori reads neither woff2 nor variable fonts, so this is static Roboto
// rather than the site's Roboto Flex
export const OPEN_GRAPH_FONT_SUBSETS = [
  "latin",
  "latin-ext",
  "cyrillic",
  "cyrillic-ext",
];
export const OPEN_GRAPH_FONT_WEIGHTS = [400, 700, 900] as const;
