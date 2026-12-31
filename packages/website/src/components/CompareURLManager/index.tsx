import { useEffect } from "react";
import { parse, stringify } from "urlon";
import { api } from "../../api/dynamic";
import { tankToCompareMember } from "../../core/blitzkit/tankToCompareMember";
import {
  CompareEphemeral,
  type CompareMember,
} from "../../stores/compareEphemeral";

const tankDefinitions = await api.tanks();

function writeURL(members: CompareMember[]) {
  const search = new URLSearchParams(window.location.search);

  search.set("state", stringify(members.map(({ state }) => state.tank)));

  window.history.replaceState(
    window.history.state,
    "",
    `${window.location.pathname}?${search.toString()}`,
  );
}

// Keeps the members and the url in sync, so the url is always shareable
// TODO: go back to an astro script asap once safari 27 is widely adopted.
// Converted to react in cd22510ae only so that IslandQueue can queue it
export function CompareURLManager() {
  useEffect(() => {
    // Tanks come from the url on load...
    const state = new URLSearchParams(window.location.search).get("state");

    if (state !== null) {
      const tanks: number[] = parse(state);

      CompareEphemeral.mutate((draft) => {
        draft.members = tanks
          .filter((id) => id in tankDefinitions.tanks)
          .map((id) => tankDefinitions.tanks[id])
          .map(tankToCompareMember);
      });
    }

    // ...and are written back whenever they change
    writeURL(CompareEphemeral.state.members);

    return CompareEphemeral.on((state) => state.members, writeURL);
  }, []);

  return null;
}
