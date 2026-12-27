import type { AverageDefinitions, TankDefinitions } from "@blitzkit/protos";

// Battles an average player needs in one tank to research the next. Null when
// the tank has no averages or the next one isn't researched with XP
export function battlesToResearch(
  { tanks }: TankDefinitions,
  { averages }: AverageDefinitions,
  from: number,
  to: number,
) {
  const cost = tanks[to].research_cost?.research_cost_type;

  if (cost?.$case !== "xp" || !(from in averages)) return null;

  const { xp, battles } = averages[from].mu!;

  return Math.ceil(cost.value / (xp / battles));
}
