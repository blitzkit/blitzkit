import type { CompareMember } from "../../stores/compareEphemeral";

// The same tank can be added more than once, so its keys count its occurrences
export function compareMemberKeys(members: CompareMember[]) {
  const occurrences = new Map<number, number>();

  return members.map(({ state }) => {
    let occurrence = 0;

    if (occurrences.has(state.tank)) occurrence = occurrences.get(state.tank)!;

    occurrences.set(state.tank, occurrence + 1);

    return `${state.tank}-${occurrence}`;
  });
}
