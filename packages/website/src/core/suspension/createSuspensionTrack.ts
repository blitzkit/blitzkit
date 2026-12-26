import type { Suspension } from "@blitzkit/protos";
import { Box3, type Object3D } from "three";
import { measureWheel } from "../three/measureWheel";
import { TrackProfile } from "../three/TrackProfile";
import { fitChain } from "./fitChain";
import { SuspensionTrack } from "./SuspensionTrack";
import type { SuspensionWheelPose } from "./types";

// Like chassis_track_L, or chassis_track_L_01 and chassis_track_L_02 on tanks with
// two per side
const TRACK_NAME = /^chassis_track_([LR])(?:_(\d+))?/;

// Numbered from 1 on each side, in the order of the suspension's wheels
const WHEEL_NAME = /^chassis_wheel_[LR]_(\d+)/;

// The simulated chain of a track node, if it has one
export function createSuspensionTrack(
  node: Object3D,
  wheelNodes: Object3D[],
  suspension: Suspension,
) {
  const match = node.name.match(TRACK_NAME);

  if (match === null) return null;

  const [, side, number = "1"] = match;
  // Chains are numbered from 0, nodes from 1
  const index = Number(number) - 1;
  const chains =
    side === "L" ? suspension.left_chains : suspension.right_chains;

  if (!(index in chains)) return null;

  const mesh = new Box3().setFromObject(node);
  const wheels = wheelNodes
    .map((wheel) => {
      const [, number] = wheel.name.match(WHEEL_NAME)!;

      return {
        ...measureWheel(wheel),

        movable: suspension.wheels[Number(number) - 1].movable,
      };
    })
    .filter(({ box }) => box.max.x > mesh.min.x && box.min.x < mesh.max.x)
    .map(
      ({ center, radius, movable }) =>
        ({
          // The model faces -Z
          position: -center.z,
          height: center.y,
          radius,
          movable,
        }) satisfies SuspensionWheelPose,
    );

  const chain = fitChain(chains[index].points, mesh);
  const profile = new TrackProfile(node);

  return new SuspensionTrack(chain, wheels, suspension, profile);
}
