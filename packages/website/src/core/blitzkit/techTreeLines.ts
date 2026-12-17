import type { TankDefinitions } from "@blitzkit/protos";

export type TechTreeLine = number[];

// Every route from the tank back to tier 1, each listed from tier 1 up. Tier 2
// tanks and tanks with one ancestor follow a single parent (the first one
// still in the game), so only real branches split into separate routes
export function techTreeLines(tanks: TankDefinitions, id: number) {
  function extend(line: TechTreeLine): TechTreeLine[] {
    const root = tanks.tanks[line.at(-1)!];

    if (root.ancestors.length === 0 || root.tier === 1) return [line];

    if (root.ancestors.length === 1 || root.tier === 2) {
      const ancestor =
        root.ancestors.find((ancestor) => !tanks.tanks[ancestor].deprecated) ??
        root.ancestors[0];

      return extend([...line, ancestor]);
    }

    return root.ancestors.flatMap((ancestor) => extend([...line, ancestor]));
  }

  return extend([id]).map((line) => line.reverse());
}
