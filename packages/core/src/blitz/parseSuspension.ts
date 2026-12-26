import type {
  Suspension,
  SuspensionWheel,
  TrackChain,
  TrackChainPoint,
} from "@blitzkit/protos";
import { mapValues, times } from "lodash-es";
import type { TankParametersSuspension } from "../types/tankParameters";

const ENTRY_SIZE = 12;

function readEntries<Entry>(
  base64: string,
  read: (view: DataView, offset: number) => Entry,
) {
  const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
  const view = new DataView(bytes.buffer);

  return times(bytes.length / ENTRY_SIZE, (index) =>
    read(view, index * ENTRY_SIZE),
  );
}

function parseWheel(view: DataView, offset: number) {
  return {
    movable: view.getUint32(offset, true) !== 0,
    up: view.getFloat32(offset + 4, true),
    down: view.getFloat32(offset + 8, true),
  } satisfies SuspensionWheel;
}

function parseTrackChainPoint(view: DataView, offset: number) {
  return {
    position: view.getFloat32(offset, true),
    height: view.getFloat32(offset + 4, true),
    on_wheel: view.getUint32(offset + 8, true) !== 0,
  } satisfies TrackChainPoint;
}

// Older files hold the only chain of a side on its own instead of by track index
function parseTrackChains(
  chains: Record<string, string> | undefined,
  chain: string | undefined,
) {
  return mapValues(
    chains ?? { 0: chain! },
    (base64) =>
      ({
        points: readEntries(base64, parseTrackChainPoint),
      }) satisfies TrackChain,
  );
}

export function parseSuspension(suspension: TankParametersSuspension) {
  const { trackBendingInfo, trackLayingInfo } = suspension;

  let wheels: SuspensionWheel[];
  let physical: Suspension["physical"];

  if (suspension.wheels === undefined) {
    wheels = suspension.physicalWheels!.map((wheel) => ({
      movable: wheel.movable,
      up: wheel.up,
      down: wheel.down,
      outside: wheel.outside,
      track_index: wheel.trackIndex,
      track_offset: wheel.trackOffset,
    }));
  } else {
    wheels = readEntries(suspension.wheels, parseWheel);
  }

  if (suspension.usePhysicalSuspension === true) {
    physical = {
      front_drive_wheel: suspension.frontDriveWheel ?? false,
      override_relaxed_force: suspension.overrideRelaxedForce ?? false,
      relaxed_force: suspension.relaxedForce,
      stressed_force: suspension.stressedForce,
      state_transition_time: suspension.stateTransitionTime,
    };
  }

  const left_chains = parseTrackChains(
    suspension.leftTrackChains,
    suspension.leftTrackChain,
  );
  const right_chains = parseTrackChains(
    suspension.rightTrackChains,
    suspension.rightTrackChain,
  );

  return {
    enabled: suspension.enabled,
    wheels_reaction_speed: suspension.wheelsReactionSpeed,
    chunk_prototype_extending: suspension.chunkPrototypeExtending,
    wheels,
    left_chains,
    right_chains,
    bending: {
      front_drive_wheel: trackBendingInfo.frontDriveWheel,
      upper_min: trackBendingInfo.upperMin,
      upper_factor: trackBendingInfo.upperFactor,
      front_factor: trackBendingInfo.frontFactor,
      back_factor: trackBendingInfo.backFactor,
      length_power: trackBendingInfo.lengthPower,
      speed: trackBendingInfo.speed,
    },
    laying: {
      bending_factor: trackLayingInfo.bendingFactor,
      length_power: trackLayingInfo.lengthPower,
      point_count_power: trackLayingInfo.pointCountPower,
      pressure_power: trackLayingInfo.pressurePower,
      primary_power: trackLayingInfo.primaryPower,
    },
    physical,
  } satisfies Suspension;
}
