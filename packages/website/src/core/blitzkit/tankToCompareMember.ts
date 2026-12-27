import type { TankDefinition } from "@blitzkit/protos";
import type { CompareMember } from "../../stores/compareEphemeral";
import { createTankState } from "../../tankopedia/createTankState";

export function tankToCompareMember(tank: TankDefinition) {
  return { state: createTankState(tank) } satisfies CompareMember;
}
