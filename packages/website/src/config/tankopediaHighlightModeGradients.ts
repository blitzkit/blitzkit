import { TankopediaHighlightMode } from "../stores/tankopediaPersistent/constants";

// the fragment shader's colors, from no penetration to certain penetration
export const TANKOPEDIA_HIGHLIGHT_MODE_GRADIENTS = new Map([
  [TankopediaHighlightMode.Classic, ["var(--red-a9)", "var(--gray-a9)"]],
  [TankopediaHighlightMode.Contrast, ["var(--red-a9)", "var(--green-a9)"]],
  [
    TankopediaHighlightMode.Advanced,
    ["var(--red-a9)", "var(--pink-a9)", "var(--cyan-a9)", "var(--green-a9)"],
  ],
]);

// static armor's colors, by thickness
export const TANKOPEDIA_THICKNESS_GRADIENT = [
  "var(--red-a9)",
  "var(--amber-a9)",
  "var(--green-a9)",
  "var(--iris-a9)",
  "var(--pink-a9)",
];
