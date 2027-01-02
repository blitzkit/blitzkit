import {
  TankIconDensity,
  TankIconSize,
} from "@blitzkit/core/src/images/tankIcons";

// By their file names on the CDN
export const TANK_ICONS = new Map([
  ["big", { size: TankIconSize.Big, density: TankIconDensity.Double }],
  ["small", { size: TankIconSize.Small, density: TankIconDensity.Standard }],
]);
