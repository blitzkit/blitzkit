import type { TankDefinitions } from "@blitzkit/protos";

// Adds the tanks that must have been researched to reach the known ones. Those
// with several ancestors could have been reached through any, so they stop it
export function inferResearchedTanks(
  { tanks }: TankDefinitions,
  known: number[],
) {
  const researched = new Set(known);

  // Also goes over the tanks added along the way
  for (const id of researched) {
    // Wargaming still lists tanks that were removed from the game
    if (!(id in tanks)) continue;

    const ancestors = tanks[id].ancestors.filter(
      (ancestor) => !tanks[ancestor].deprecated,
    );

    if (ancestors.length === 1) researched.add(ancestors[0]);
  }

  return researched;
}
