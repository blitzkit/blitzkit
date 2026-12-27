import {
  TankPriceType,
  TankType,
  type TankDefinitions,
} from "@blitzkit/protos";
import { sortBy } from "lodash-es";
import { GOLD_TO_CREDITS } from "../config/goldToCredits";
import type { TechTreeLine } from "../core/blitzkit/techTreeLines";
import { remainingTechTreeRoute } from "./remainingTechTreeRoute";

export interface TechTreeCost {
  xp: number;
  credits: number;
  gold: number;
}

export interface TechTreeRouteCost {
  full: TechTreeCost;
  // Without what the player is already past
  remaining: TechTreeCost;
}

// What researching and buying the tanks costs, modules left out
function techTreeCost({ tanks }: TankDefinitions, ids: number[]) {
  let xp = 0;
  let credits = 0;
  let gold = 0;

  for (const id of ids) {
    const { type, price, research_cost } = tanks[id];
    const research = research_cost?.research_cost_type;
    const { type: priceType, value } = price!;

    if (research?.$case === "xp") xp += research.value;

    if (priceType === TankPriceType.TANK_PRICE_TYPE_GOLD) {
      gold += value;
    } else if (type === TankType.TANK_TYPE_PREMIUM) {
      gold += value / GOLD_TO_CREDITS;
    } else {
      credits += value;
    }
  }

  return { xp, credits, gold } satisfies TechTreeCost;
}

export function techTreeRouteCost(
  tankDefinitions: TankDefinitions,
  route: TechTreeLine,
  researched: Set<number>,
) {
  const remainingRoute = remainingTechTreeRoute(route, researched);
  const full = techTreeCost(tankDefinitions, route);
  const remaining = techTreeCost(tankDefinitions, remainingRoute);

  return { full, remaining } satisfies TechTreeRouteCost;
}

// XP is the harder one to earn, so credits only break ties. Gold never differs,
// since only tanks without ancestors cost any. Routes with as much left, like
// those to a researched tank, are told apart by their full cost
export function cheapestTechTreeRouteCost(costs: TechTreeRouteCost[]) {
  return sortBy(
    costs,
    ({ remaining }) => remaining.xp,
    ({ remaining }) => remaining.credits,
    ({ full }) => full.xp,
    ({ full }) => full.credits,
  )[0];
}
