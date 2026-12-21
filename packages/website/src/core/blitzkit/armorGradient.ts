import type { ArmorColorStop } from "../../types/tankArmor";

export function armorGradient(stops: ArmorColorStop[]) {
  const maxRatio = stops.at(-1)!.ratio;
  const colors = stops
    .map(({ ratio, color }) => `${color} ${(ratio / maxRatio) * 100}%`)
    .join(", ");

  // three mixes colors in linear space, so the gradient has to as well
  return `linear-gradient(to top in srgb-linear, ${colors})`;
}
