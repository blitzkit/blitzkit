import { groupBy, mean, sortBy } from "lodash-es";
import type { Vector2Tuple } from "three";
import { MapSketchTeam } from "../../config/mapSketch";
import type { MapLayout } from "./layout";
import { minimapFrame } from "./minimapFrame";

export interface MinimapSpawn {
  team: MapSketchTeam;
  // Absent when the team has a single, unnumbered spawn
  pointNumber?: number;
  // Fractions of the board, from the top left
  position: Vector2Tuple;
}

export interface MinimapBase {
  // Supremacy bases only; the encounter base carries a flag instead
  letter?: string;
  position: Vector2Tuple;
}

export interface MinimapOverlay {
  spawns: MinimapSpawn[];
  encounterBases: MinimapBase[];
  supremacyBases: MinimapBase[];
  // The scene's team number drawn as each sketch team
  teams: Map<number, MapSketchTeam>;
}

const LETTER_A = "A".charCodeAt(0);

export function minimapOverlay(layout: MapLayout) {
  const { centerX, centerY, size } = minimapFrame(layout.playableBounds);

  function toBoard(x: number, y: number) {
    return [
      (x - centerX) / size + 0.5,
      0.5 - (y - centerY) / size,
    ] satisfies Vector2Tuple;
  }

  const teamPoints = groupBy(layout.spawnPoints, (point) => point.team);

  // Green is whichever team starts furthest toward the bottom left
  const teamNumbers = sortBy(Object.keys(teamPoints).map(Number), (team) =>
    mean(teamPoints[team].map(({ position: [x, y] }) => x + y)),
  );
  const teams = new Map<number, MapSketchTeam>([
    [teamNumbers[0], MapSketchTeam.Green],
    [teamNumbers[1], MapSketchTeam.Red],
  ]);

  const spawns: MinimapSpawn[] = [];

  for (const team of teamNumbers) {
    const points = teamPoints[team];
    const numbered = points.filter((point) => point.pointNumber !== undefined);
    const groups = groupBy(
      numbered.length === 0 ? points : numbered,
      (point) => point.pointNumber,
    );
    const groupKeys = Object.keys(groups);

    for (const key of groupKeys) {
      const group = groups[key];
      const x = mean(group.map(({ position }) => position[0]));
      const y = mean(group.map(({ position }) => position[1]));

      spawns.push({
        team: teams.get(team)!,
        pointNumber: groupKeys.length === 1 ? undefined : Number(key),
        position: toBoard(x, y),
      });
    }
  }

  if (layout.controlPoints.length !== 1) {
    throw new Error(
      `Expected one encounter base, found ${layout.controlPoints.length}`,
    );
  }

  const encounterBases = layout.controlPoints.map(
    ({ position: [x, y] }) =>
      ({ position: toBoard(x, y) }) satisfies MinimapBase,
  );
  const supremacyBases = sortBy(
    layout.strategicPoints,
    (point) => point.baseId,
  ).map(
    ({ baseId, position: [x, y] }) =>
      ({
        letter: String.fromCharCode(LETTER_A + baseId),
        position: toBoard(x, y),
      }) satisfies MinimapBase,
  );

  return {
    spawns,
    encounterBases,
    supremacyBases,
    teams,
  } satisfies MinimapOverlay;
}
