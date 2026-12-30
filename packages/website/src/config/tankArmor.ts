import {
  greenDark,
  irisDark,
  pinkDark,
  redDark,
  yellowDark,
} from "@radix-ui/colors";
import type { ArmorColorStop } from "../types/tankArmor";

// pushes surfaces back so their own outlines aren't buried in them
export const TANK_ARMOR_POLYGON_OFFSET = {
  polygonOffset: true,
  polygonOffsetFactor: 1,
  polygonOffsetUnits: 1,
};
// in degrees, edges sharper than this are outlined, and stay hard when modules are smoothed
export const TANK_ARMOR_EDGE_ANGLE = 45;

// ratios are of the thickness range, thinnest first
export const PRIMARY_ARMOR_COLORS = [
  { ratio: 0, color: greenDark.green9 },
  { ratio: 0.5, color: yellowDark.yellow9 },
  { ratio: 1, color: redDark.red9 },
  { ratio: 1.5, color: redDark.red4 },
] satisfies ArmorColorStop[];

export const SPACED_ARMOR_COLORS = [
  { ratio: 0, color: pinkDark.pink9 },
  { ratio: 1, color: irisDark.iris9 },
] satisfies ArmorColorStop[];
