import type { TankDefinitions } from "@blitzkit/protos";
import { uniq } from "lodash-es";
import { techTreeLines } from "../core/blitzkit/techTreeLines";

// The closest relatives of the tank, highest tier first. Steps away from the
// tank one tier at a time in both directions, taking every branch of a step
// before the next one. Higher tiers win when the last step doesn't fully fit
export function techTreeFamily(
  tanks: TankDefinitions,
  id: number,
  count: number,
) {
  const routes = techTreeLines(tanks, id).map((line) => line.toReversed());
  const longestRoute = Math.max(...routes.map((route) => route.length));

  let family = [id];
  let successors = [id];
  let distance = 1;

  while (
    family.length <= count &&
    (successors.length > 0 || distance < longestRoute)
  ) {
    const ancestors = routes.flatMap((route) =>
      route.slice(distance, distance + 1),
    );

    successors = uniq(
      successors.flatMap((successor) => tanks.tanks[successor].successors),
    ).filter((successor) => !tanks.tanks[successor].deprecated);
    family = uniq([
      ...family,
      ...successors,
      ...ancestors.filter((ancestor) => !tanks.tanks[ancestor].deprecated),
    ]);
    distance++;
  }

  return family
    .slice(1, count + 1)
    .sort((a, b) => tanks.tanks[b].tier - tanks.tanks[a].tier);
}
