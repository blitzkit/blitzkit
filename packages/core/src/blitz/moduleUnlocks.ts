import type { ModuleType, ResearchCost, Unlock } from "@blitzkit/protos";
import { BLITZ_MODULE_TYPE_TO_BLITZKIT } from "../config/blitzModuleTypeToBlitzkit";
import type { BlitzModuleType } from "../types/blitzModuleType";
import type { UnlocksListing } from "../types/vehicleDefinitions";
import { type NationVehicles, resolveModuleId } from "./nationVehicles";

// Something a module researches
export interface ModuleUnlock {
  type: ModuleType;
  id: number;
  // Experience, or `currency:amount`
  cost: number | string;
}

// Like `prx_season_3:120`
const SEASONAL_TOKENS_PATTERN = /prx_season_(\d+):(\d+)/;

export function listModuleUnlocks(
  vehicles: NationVehicles,
  unlocks: UnlocksListing,
) {
  if (unlocks === undefined || unlocks === "") return [];

  return Object.entries(unlocks).flatMap(([name, items]) => {
    if (!(name in BLITZ_MODULE_TYPE_TO_BLITZKIT)) {
      throw new Error(`Unknown module type "${name}"`);
    }

    const type = BLITZ_MODULE_TYPE_TO_BLITZKIT[name as keyof BlitzModuleType];

    return [items].flat().map(
      (item) =>
        ({
          type,
          id: resolveModuleId(vehicles, type, item["#text"]),
          cost: item.cost,
        }) satisfies ModuleUnlock,
    );
  });
}

export function createUnlock({ id, type, cost }: ModuleUnlock) {
  if (typeof cost === "number") {
    return { id, type, cost: { type: "xp", value: cost } } satisfies Unlock;
  }

  const [currency, amount] = cost.split(":");

  return {
    id,
    type,
    cost: { type: currency, value: Number(amount) },
  } satisfies Unlock;
}

export function createResearchCost({ cost }: ModuleUnlock) {
  if (typeof cost === "number") {
    return {
      research_cost_type: { $case: "xp", value: cost },
    } satisfies ResearchCost;
  }

  const match = SEASONAL_TOKENS_PATTERN.exec(cost);

  if (match === null) throw new Error(`Unknown research cost "${cost}"`);

  const [season, tokens] = match.slice(1).map(Number);

  return {
    research_cost_type: { $case: "seasonal_tokens", value: { season, tokens } },
  } satisfies ResearchCost;
}
