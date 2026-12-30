import { SEARCH_KEYS } from "@blitzkit/core";
import type { TankDefinition } from "@blitzkit/protos";
import fuzzysort from "fuzzysort";
import { api } from "../../api/dynamic";
import { awaitableTankNames } from "../awaitables/tankNames";

const [tankDefinitions, tankNames] = await Promise.all([
  api.tanks(),
  awaitableTankNames,
]);

export function searchTanks(search: string, tanks: TankDefinition[]) {
  const ids = new Set(tanks.map(({ id }) => id));
  const names = tankNames.filter(({ id }) => ids.has(id));

  return fuzzysort
    .go(search, names, { keys: SEARCH_KEYS })
    .map((result) => tankDefinitions.tanks[result.obj.id]);
}
