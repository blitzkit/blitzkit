import type { TankEnvironment } from "@blitzkit/core";
import objectHash from "object-hash";
import { useMemo } from "react";
import { api } from "../api/dynamic";
import { Tankopedia, TankopediaRelativeAgainst } from "../stores/tankopedia";
import { createTankState } from "../tankopedia/createTankState";
import type { ComputedCharacteristics } from "../types/characteristics";
import { DuelSide } from "../types/duelSide";
import { computeCharacteristics } from "./useCharacteristics";
import { useDuelModules } from "./useDuelModules";

const tankDefinitions = await api.tanks();

const candidateStates = new Map(
  Object.values(tankDefinitions.tanks).map((candidate) => {
    const state = createTankState(candidate);
    const turret = candidate.turrets.find((t) => t.id === state.turret)!;
    const gun = turret.guns.find((g) => g.id === state.gun)!;

    return [
      candidate.id,
      {
        state,
        shells: gun.shells.map((shell) => shell.id),
      },
    ];
  }),
);

// Every tank page in a tier and class compares against the same peers, so
// the build shares their characteristics across pages. Each page's store
// makes its own environment object, so the cache is keyed by its contents,
// and it holds one environment at a time.
const cache = {
  environment: "",
  characteristics: new Map<number, Map<number, ComputedCharacteristics>>(),
};

function cachedCharacteristics(
  candidate: number,
  shell: number,
  environment: TankEnvironment,
) {
  let shells = cache.characteristics.get(candidate);

  if (shells === undefined) {
    shells = new Map();
    cache.characteristics.set(candidate, shells);
  }

  let characteristics = shells.get(shell);

  if (characteristics === undefined) {
    const { state: candidateState } = candidateStates.get(candidate)!;
    const state = { ...candidateState, shell };

    characteristics = computeCharacteristics(
      { [DuelSide.Protagonist]: state, [DuelSide.Antagonist]: state },
      environment,
    );
    shells.set(shell, characteristics);
  }

  return characteristics;
}

export function useComparisonCharacteristics() {
  const environment = Tankopedia.use((state) => state.environment);

  const protagonist = useDuelModules(DuelSide.Protagonist);
  const protagonistShellIndex = protagonist.gun.shells.findIndex(
    (s) => s.id === protagonist.shell.id,
  );

  const relativeAgainst = Tankopedia.use((state) => state.relative_against);

  const candidates = useMemo(() => {
    return Object.values(tankDefinitions.tanks).filter((candidate) => {
      switch (relativeAgainst) {
        case TankopediaRelativeAgainst.ClassAndTier:
          return (
            candidate.tier === protagonist.tank.tier &&
            candidate.class === protagonist.tank.class
          );

        case TankopediaRelativeAgainst.Tier:
          return candidate.tier === protagonist.tank.tier;

        case TankopediaRelativeAgainst.All:
          return true;
      }
    });
  }, [protagonist.tank, relativeAgainst]);

  const characteristics = useMemo(() => {
    const environmentKey = objectHash(environment);

    if (cache.environment !== environmentKey) {
      cache.environment = environmentKey;
      cache.characteristics.clear();
    }

    return candidates.map((candidate) => {
      const { shells } = candidateStates.get(candidate.id)!;
      const stateShellIndex = Math.min(
        shells.length - 1,
        protagonistShellIndex,
      );

      return cachedCharacteristics(
        candidate.id,
        shells[stateShellIndex],
        environment,
      );
    });
  }, [candidates, environment, protagonistShellIndex]);

  return characteristics;
}
