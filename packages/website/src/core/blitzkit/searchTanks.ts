import { SEARCH_KEYS } from "@blitzkit/core";
import fuzzysort from "fuzzysort";
import { api } from "../../api/dynamic";
import { awaitableTankNames } from "../awaitables/tankNames";

const [tankDefinitions, tankNames] = await Promise.all([
  api.tanks(),
  awaitableTankNames,
]);

export function searchTanks(search: string) {
  return fuzzysort
    .go(search, tankNames, { keys: SEARCH_KEYS })
    .map((result) => tankDefinitions.tanks[result.obj.id]);
}
