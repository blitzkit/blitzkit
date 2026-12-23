import type { TankEnvironment } from "@blitzkit/core";
import type { TankState } from "../tankopedia/tankState";

// Everything the characteristics of a loadout depend on, itself as the
// protagonist
export interface LoadoutDuel {
  protagonist: TankState;
  antagonist: TankState;
  environment: TankEnvironment;
}

// The loadout without something and with it
export interface LoadoutChange {
  before: TankState;
  after: TankState;
}
