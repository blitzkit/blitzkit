import type {
  BlitzModuleType,
  DeviceHealth,
  VehicleDefinitionArmor,
} from "@blitzkit/core";

export interface VehicleDefinitions {
  invisibility: {
    moving: number;
    still: number;
    firePenalty: number;
  };
  crew: Record<BlitzCrewType, string | string[]>;
  speedLimits: {
    forward: number;
    backward: number;
  };
  consumableSlots: number;
  provisionSlots: number;
  // Tier 11 tanks only, parsed separately because it needs attributes
  upgradeProgression?: object;
  optDevicePreset: string | string[];
  hull: {
    armor: VehicleDefinitionArmor;
    turretPositions: { turret: string };
    turretInitialRotation?: { yaw: 0; pitch: 6.5; roll: 0 };
    maxHealth: number;
    ammoBayHealth: DeviceHealth;
    weight: number;
  };
  chassis: {
    [key: string]: DeviceHealth & {
      unlocks: UnlocksListing;
      weight: number;
      terrainResistance: string;
      rotationSpeed: number;
      userString: string;
      shotDispersionFactors: {
        vehicleMovement: number;
        vehicleRotation: number;
      };
      level: number;
      hullPosition: string;
      bulkHealthFactor: number;
      armor: {
        leftTrack:
          | number
          | {
              chanceToHitByProjectile: number;
              chanceToHitByExplosion: number;
              "#text": number;
            };
        rightTrack:
          | number
          | {
              chanceToHitByProjectile: number;
              chanceToHitByExplosion: number;
              "#text": number;
            };
      };
    };
  };
  engines: {
    [key: string]: {
      unlocks: UnlocksListing;
    };
  };
  // Every tank has exactly one, defined in the nation's fuelTanks.xml
  fuelTanks: Record<string, string>;
  turrets0: {
    [key: string]: {
      unlocks: UnlocksListing;
      rotationSpeed: number;
      weight: number;
      circularVisionRadius: number;
      maxHealth: number;
      turretRotatorHealth: DeviceHealth;
      surveyingDeviceHealth: DeviceHealth;
      armor: VehicleDefinitionArmor;
      userString: string;
      level: number;
      yawLimits: string | string[];
      gunPosition: string | string[];
      models: { undamaged: string };
      hitTester: {
        collisionModel: string;
      };
      guns: {
        [key: string]: VehicleDefinitionGun;
      };
    };
  };
  extras?: {
    armorsStatesController?: {
      state: [
        {
          id: 0;
          armors: string;
          type: "default";
          enabled: true;
          factorsModifiers: "";
          default: "";
        },
        {
          id: 1;
          armors: string;
          type: "default";
          enabled: false;
          factorsModifiers: "";
        },
      ];
    };
  };
}

export enum BlitzCrewType {
  Commander = "commander",
  Radioman = "radioman",
  Gunner = "gunner",
  Driver = "driver",
  Loader = "loader",
}

// Empty elements parse to an empty string
export type UnlocksListing = BlitzModuleType | "" | undefined;

// A turret gun as its tank lists it, which overrides the shared gun entry
export interface VehicleDefinitionGun {
  unlocks: UnlocksListing;
  armor: VehicleDefinitionArmor & {
    gun?:
      | number
      | {
          chanceToHitByProjectile: number;
          chanceToHitByExplosion: number;
          "#text": number;
        };
  };
  invisibilityFactorAtShot: number | number[];
  reloadTime: number;
  aimingTime?: number;
  shotDispersionRadius: number;
  shotDispersionFactors?: {
    turretRotation: number;
    afterShot: number;
    whileGunDamaged: number;
  };
  maxAmmo: number;
  extraPitchLimits?: {
    front?: string;
    back?: string;
    transition?: number | number[];
  };
  pitchLimits?: string | string[];
  pumpGunMode?: boolean;
  pumpGunReloadTimes?: string;
  clip?: { count: number; rate: number };
  burst?: { count: number; rate: number };
  models: { undamaged: string };
  extras?: {
    trayShell?: {
      kinds: string;
      sectors: Record<
        string,
        { id: number; distance: number; factor: number }[]
      >;
    };
  };
}
