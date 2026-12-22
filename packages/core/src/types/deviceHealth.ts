// The health of a module, wherever a vehicle's files define one
export interface DeviceHealth {
  maxHealth: number;
  // What the crew repairs a destroyed module back up to
  maxRegenHealth: number;
  repairCost: number;
}
