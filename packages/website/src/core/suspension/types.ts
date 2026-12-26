// The client works on tracks in the side plane of the tank
export interface SuspensionPoint {
  // Meters toward the front of the tank
  position: number;
  height: number;
}

export interface SuspensionWheelPose extends SuspensionPoint {
  radius: number;
  // Follows the ground, unlike drive wheels, idlers and return rollers
  movable: boolean;
}

export enum HangingSegmentType {
  Upper = 1,
  Front = 2,
  Back = 3,
  // Part of an upper one between two wheels it lies on
  Contact = 4,
}

export interface HangingSegment {
  type: HangingSegmentType;
  // Indices into the chain
  start: number;
  end: number;
  points: number[];
}

// A wheel an upper segment can rest on, and the points that can touch it
export interface SegmentSupport {
  wheel: SuspensionWheelPose;
  points: number[];
}
