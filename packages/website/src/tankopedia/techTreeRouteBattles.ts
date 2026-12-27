import type { AverageDefinitions, TankDefinitions } from "@blitzkit/protos";
import type { TechTreeLine } from "../core/blitzkit/techTreeLines";
import { battlesToResearch } from "./battlesToResearch";
import { remainingTechTreeRoute } from "./remainingTechTreeRoute";

export interface TechTreeRouteBattles {
  full: number;
  // Without what the player is already past
  remaining: number;
}

// Null when a tank along the way has no averages, since the total would come
// out too low to compare
export function techTreeRouteBattles(
  tankDefinitions: TankDefinitions,
  averageDefinitions: AverageDefinitions,
  route: TechTreeLine,
  researched: Set<number>,
) {
  const remainingRoute = remainingTechTreeRoute(route, researched);
  let full = 0;
  let remaining = 0;

  for (let index = 1; index < route.length; index++) {
    const to = route[index];
    const battles = battlesToResearch(
      tankDefinitions,
      averageDefinitions,
      route[index - 1],
      to,
    );

    if (battles === null) return null;

    full += battles;

    if (remainingRoute.includes(to)) remaining += battles;
  }

  return { full, remaining } satisfies TechTreeRouteBattles;
}
