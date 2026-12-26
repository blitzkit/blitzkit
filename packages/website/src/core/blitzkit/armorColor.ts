import { Color } from "three";
import type { ArmorColorStop } from "../../types/tankArmor";

export function armorColor(stops: ArmorColorStop[], ratio: number) {
  const nextIndex = stops.findIndex((stop) => stop.ratio >= ratio);

  if (nextIndex === -1) return new Color(stops.at(-1)!.color);
  if (nextIndex === 0) return new Color(stops[0].color);

  const previous = stops[nextIndex - 1];
  const next = stops[nextIndex];
  const progress = (ratio - previous.ratio) / (next.ratio - previous.ratio);
  const nextColor = new Color(next.color);

  return new Color(previous.color).lerp(nextColor, progress);
}
