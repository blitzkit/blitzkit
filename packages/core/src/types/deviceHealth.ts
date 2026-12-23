// The health of a module, wherever a vehicle's files define one
export interface DeviceHealth {
  maxHealth: number;
  // What the crew repairs a destroyed module back up to
  maxRegenHealth: number;
  // What a destroyed module has to be repaired to before it works again. The
  // ammo bay and fuel tank have none
  hysteresisHealth?: number;
  healthRegenPerSec: number;
  repairCost: number;
}
