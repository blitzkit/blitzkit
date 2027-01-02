import type { Crew } from "@blitzkit/protos";
import { BLITZ_CREW_TYPE_TO_BLITZKIT } from "../config/blitzCrewTypeToBlitzkit";
import type {
  BlitzCrewType,
  VehicleDefinitions,
} from "../types/vehicleDefinitions";

function resolveCrewType(name: string) {
  if (!(name in BLITZ_CREW_TYPE_TO_BLITZKIT)) {
    throw new Error(`Unknown crew type "${name}"`);
  }

  return BLITZ_CREW_TYPE_TO_BLITZKIT[name as BlitzCrewType];
}

export function createCrew(raw: VehicleDefinitions["crew"]) {
  const crew: Crew[] = [];

  for (const [key, members] of Object.entries(raw)) {
    if (key === "#text") continue;

    const type = resolveCrewType(key);

    // A repeated tag, which is a list, is several members without other roles
    if (Array.isArray(members)) {
      crew.push({ type, count: members.length, substitute: [] });
      continue;
    }

    // The other roles this member fills
    const substitute = members
      .split(/\s+/)
      .filter((name) => name !== "")
      .map(resolveCrewType);

    crew.push({ type, count: 1, substitute });
  }

  return crew;
}
