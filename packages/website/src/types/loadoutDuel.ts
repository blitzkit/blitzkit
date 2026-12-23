import type { TankEnvironment } from "@blitzkit/core";
import type { DuelMembers } from "./duelMembers";

// Everything the characteristics of a loadout depend on, itself as the
// protagonist
export interface LoadoutDuel {
  members: DuelMembers;
  environment: TankEnvironment;
}

interface LoadoutDuelPart {
  members?: Partial<DuelMembers>;
  environment?: TankEnvironment;
}

// The parts of a duel that differ without something and with it
export interface LoadoutChange {
  before: LoadoutDuelPart;
  after: LoadoutDuelPart;
}
