import type { TankDefinition } from "@blitzkit/protos";
import { sum } from "lodash-es";
import { api } from "../api/dynamic";
import { CHARACTERISTICS_GROUPS } from "../config/characteristicsGroups";
import { computeDefaultCharacteristics } from "../hooks/useCharacteristics";
import { SimilarTankScope } from "../types/similarTankScope";
import { rankingValue } from "./calculateRankings";
import { sortableCharacteristics } from "./sortableCharacteristics";

export interface SimilarTank {
  id: number;
  similarity: number;
}

const tanks = await api.tanks();

// Indented rows break a stat down further or restate it, so counting them would
// weigh the same trait several times
const comparedCharacteristics = [...sortableCharacteristics].filter((name) => {
  for (const group of CHARACTERISTICS_GROUPS) {
    for (const item of group.order) {
      if ("name" in item && item.name === name) return item.indent !== true;
    }
  }

  return false;
});

function dot(a: number[], b: number[]) {
  return sum(a.map((value, index) => value * b[index]));
}

// Each characteristic becomes its distance from the mean of every tank in units
// of the standard deviation, so no stat dominates by its scale. A tank without
// a value sits at the mean
function createVectors() {
  const candidates = Object.values(tanks.tanks);
  const computed = candidates.map((candidate) =>
    computeDefaultCharacteristics(candidate)!,
  );
  const vectors = new Map(candidates.map(({ id }) => [id, [] as number[]]));

  for (const name of comparedCharacteristics) {
    const column = computed.map((characteristics) => {
      const value = rankingValue(name, characteristics.get(name));

      return value !== undefined && Number.isFinite(value) ? value : undefined;
    });
    const present = column.filter((value) => value !== undefined);

    if (present.length === 0) continue;

    const mean = sum(present) / present.length;
    const deviation = Math.sqrt(
      sum(present.map((value) => (value - mean) ** 2)) / present.length,
    );

    if (deviation === 0) continue;

    candidates.forEach(({ id }, index) => {
      const value = column[index];

      vectors
        .get(id)!
        .push(value === undefined ? 0 : (value - mean) / deviation);
    });
  }

  return vectors;
}

// Built once and shared by every ranking
const vectors = createVectors();

function inScope(
  candidate: TankDefinition,
  tank: TankDefinition,
  scope: SimilarTankScope,
) {
  // TODO: go through every string union and replace them with enums
  switch (scope) {
    case SimilarTankScope.AllTiers:
      return true;

    case SimilarTankScope.SameTier:
      return candidate.tier === tank.tier;
  }
}

// Every other tank in scope, most similar first
export function rankedTanks(tank: TankDefinition, scope: SimilarTankScope) {
  const target = vectors.get(tank.id)!;
  const targetMagnitude = dot(target, target);

  return [...vectors]
    .filter(([id]) => {
      const candidate = tanks.tanks[id];

      return (
        id !== tank.id &&
        !candidate.deprecated &&
        inScope(candidate, tank, scope)
      );
    })
    .map(([id, vector]) => {
      const magnitude = Math.sqrt(targetMagnitude * dot(vector, vector));
      const cosine = magnitude === 0 ? 0 : dot(target, vector) / magnitude;
      const similarity = (cosine + 1) / 2;

      return { id, similarity } satisfies SimilarTank;
    })
    .sort((a, b) => b.similarity - a.similarity);
}
