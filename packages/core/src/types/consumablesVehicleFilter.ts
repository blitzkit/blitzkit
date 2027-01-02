export type ConsumablesVehicleFilter =
  | { minLevel: number; maxLevel: number }
  | { name: string }
  | { extendedTags: string };

export interface ConsumablesVehicleFilterSide {
  vehicle: ConsumablesVehicleFilter;
  // separated by spaces
  nations?: string;
}
