// Data/XML/item_defs/vehicles/{nation}/components/fuelTanks.xml

import type { DeviceHealth } from "./deviceHealth";

export interface FuelTankDefinitionsList {
  nextAvailableId: number;
  ids: Record<string, number>;
  shared: Record<string, FuelTankDefinition>;
}

interface FuelTankDefinition extends DeviceHealth {
  userString: string;
  description: string;
  tags: string;
  price: number;
  weight: number;
}
