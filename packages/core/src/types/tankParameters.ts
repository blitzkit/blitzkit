import { Vector3Tuple } from "three";

// Data/3d/Tanks/Parameters/<nation>/<tank>.yaml
export interface TankParameters {
  resourcesPath: {
    smallIconPath: string;
    bigIconPath: string;
    blitzModelPath: string;
  };
  collision: {
    [key: string]: {
      points: Vector3Tuple;
      bbox: {
        min: Vector3Tuple;
        max: Vector3Tuple;
      };
      averageThickness?: Record<string, number>;
    };
  };
  maskSlice?: {
    [key: string]:
      | {
          enabled: boolean;
          planePosition: Vector3Tuple;
          planeNormal: Vector3Tuple;
          planeAxis: Vector3Tuple;
          frustumConeBaseRadius: number;
          frustumConeAngleDegrees: number;
          planeSliceMode: number;
          frustumConeSliceMode: number;
        }
      | undefined;
  };
  chassis?: TankParametersChassis;
  suspension?: TankParametersSuspension;
}

export interface TankParametersChassis {
  // Track texture heights per meter, negative when mapped backwards
  textureScale: number;
}

export interface TankParametersSuspension {
  enabled: boolean;
  wheelsReactionSpeed: number;
  chunkPrototypeExtending: number;
  // Base64 of 12 bytes per wheel: movable as uint32, up and down as floats
  wheels?: string;
  physicalWheels?: TankParametersPhysicalWheel[];
  // Base64 of 12 bytes per point: position and height as floats, then a uint32
  // flag
  leftTrackChain?: string;
  rightTrackChain?: string;
  // Keyed by track index, for tanks with more than one track per side
  leftTrackChains?: Record<string, string>;
  rightTrackChains?: Record<string, string>;
  trackBendingInfo: TankParametersTrackBendingInfo;
  trackLayingInfo: TankParametersTrackLayingInfo;
  usePhysicalSuspension?: boolean;
  frontDriveWheel?: boolean;
  overrideRelaxedForce?: boolean;
  relaxedForce?: number;
  stressedForce?: number;
  stateTransitionTime?: number;
}

export interface TankParametersPhysicalWheel {
  movable: boolean;
  outside: boolean;
  trackIndex: number;
  trackOffset: number;
  up: number;
  down: number;
}

export interface TankParametersTrackBendingInfo {
  frontDriveWheel: boolean;
  upperMin: number;
  upperFactor: number;
  frontFactor: number;
  backFactor: number;
  lengthPower: number;
  speed: number;
}

export interface TankParametersTrackLayingInfo {
  bendingFactor: number;
  lengthPower: number;
  pointCountPower: number;
  pressurePower: number;
  primaryPower: number;
}
