import { ResourceType } from "@blitzkit/core";
import type { TechTreeCost } from "../tankopedia/techTreeRouteCost";

export const TECH_TREE_CURRENCIES = new Map<keyof TechTreeCost, ResourceType>([
  ["xp", ResourceType.Xp],
  ["credits", ResourceType.Credits],
  ["gold", ResourceType.Gold],
]);
