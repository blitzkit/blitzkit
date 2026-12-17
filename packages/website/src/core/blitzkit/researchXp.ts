import type { TankDefinition } from "@blitzkit/protos";

// Tier 1 tanks come unlocked, so whatever cost they carry is never paid
export function researchXp(tank: TankDefinition) {
  if (tank.research_cost === undefined || tank.tier === 1) return 0;

  const type = tank.research_cost.research_cost_type!;

  switch (type.$case) {
    case "xp":
      return type.value;

    default:
      throw new Error(`${tank.slug} is not researched with XP`);
  }
}
