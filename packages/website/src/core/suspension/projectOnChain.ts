import { clamp } from "lodash-es";
import type { SuspensionPoint } from "./types";

export interface ChainProjection {
  // The two neighboring points it lies between, and how far along
  point: number;
  next: number;
  progress: number;
  // From the chain to what was projected
  offset: SuspensionPoint;
}

// The closest place on a chain
export function projectOnChain(
  chain: SuspensionPoint[],
  { position, height }: SuspensionPoint,
) {
  let closest: ChainProjection;
  let closestDistance = Infinity;

  chain.forEach((start, point) => {
    const next = (point + 1) % chain.length;
    const run = chain[next].position - start.position;
    const rise = chain[next].height - start.height;
    const along =
      ((position - start.position) * run + (height - start.height) * rise) /
      (run ** 2 + rise ** 2);
    const progress = clamp(along, 0, 1);
    const offset = {
      position: position - (start.position + progress * run),
      height: height - (start.height + progress * rise),
    } satisfies SuspensionPoint;
    const distance = Math.hypot(offset.position, offset.height);

    if (distance >= closestDistance) return;

    closestDistance = distance;
    closest = { point, next, progress, offset };
  });

  return closest!;
}
