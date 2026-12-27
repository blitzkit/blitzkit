import type { TechTreeLine } from "../core/blitzkit/techTreeLines";

// The player continues from the last tank of the route they researched, however
// they got to it, so nothing before it is left to do
export function remainingTechTreeRoute(
  route: TechTreeLine,
  researched: Set<number>,
) {
  const reached = route.findLastIndex((id) => researched.has(id));

  return route.slice(reached + 1);
}
