import type { Suspension } from "@blitzkit/protos";
import { invalidate, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { Matrix4, Mesh, type BatchedMesh, type Object3D } from "three";
import { ANGLE_DAMPING_MAX_DELTA } from "../config/angleDamping";
import { TRACK_LAYING_SPEED } from "../config/suspension";
import { trackGrabEvent } from "../core/blitzkit/trackGrab";
import { trackScrollEvents } from "../core/blitzkit/trackScroll";
import { createSuspensionTrack } from "../core/suspension/createSuspensionTrack";
import type { SuspensionTrack } from "../core/suspension/SuspensionTrack";
import { sceneChangeEvent } from "../core/three/sceneChange";
import { TrackDeformer } from "../core/three/TrackDeformer";
import type { TrackSide } from "../types/trackSide";
import type { BatchGroup } from "./useBatchGroups";

export interface TrackSuspension {
  suspension: Suspension;
  // The one all the tracks are on
  side: TrackSide;
  wheels: Object3D[];
  // Track texture heights per meter
  textureScale: number;
}

interface DeformedItem {
  group: number;
  instance: number;
  deformer: TrackDeformer;
}

const IDENTITY = new Matrix4();

// Slackens and tightens tracks as they scroll, by swapping their meshes for ones
// that follow a simulated chain
export function useTrackSuspension(
  groups: BatchGroup[],
  config: TrackSuspension | undefined,
) {
  const batchRefs = useRef<(BatchedMesh | null)[]>([]);
  // Outlives the meshes, so tracks don't change when a skin or a turret does
  const tracks = useRef(new Map<Object3D, SuspensionTrack | null>());
  const isSettled = useRef(true);

  const simulation = useMemo(() => {
    if (config === undefined || !config.suspension.enabled) return null;

    const { wheels, suspension } = config;
    const deformed: DeformedItem[] = [];

    const deformedGroups = groups.map((batchGroup, group) => ({
      ...batchGroup,

      items: batchGroup.items.map((item, instance) => {
        const { root, matrix, mesh } = item;

        if (!tracks.current.has(root)) {
          tracks.current.set(
            root,
            createSuspensionTrack(root, wheels, suspension),
          );
        }

        const track = tracks.current.get(root)!;

        if (track === null) return item;

        const baked = mesh.geometry.clone().applyMatrix4(matrix);
        const deformer = new TrackDeformer(baked, track);

        deformed.push({ group, instance, deformer });

        return {
          ...item,

          mesh: new Mesh(deformer.geometry),
          matrix: IDENTITY,
        };
      }),
    }));

    return {
      groups: deformedGroups,
      tracks: [...tracks.current.values()].filter((track) => track !== null),
      deformed,
    };
  }, [groups, config]);

  useEffect(() => {
    if (config === undefined || simulation === null) return;

    const { textureScale, side } = config;
    const scrollEvent = trackScrollEvents.get(side)!;
    const { tracks } = simulation;
    let lastScroll = scrollEvent.last!;

    function grab() {
      const grabbed = trackGrabEvent.last!;

      if (grabbed.side !== side) return;

      for (const track of tracks) track.grab(grabbed.point);
    }

    function move() {
      const scroll = scrollEvent.last!;
      const meters = (scroll - lastScroll) / textureScale;

      lastScroll = scroll;

      if (meters === 0) return;

      for (const track of tracks) track.pull(meters);

      isSettled.current = false;
      invalidate();
    }

    isSettled.current = false;
    invalidate();

    trackGrabEvent.on(grab);
    scrollEvent.on(move);

    return () => {
      trackGrabEvent.off(grab);
      scrollEvent.off(move);
    };
  }, [config, simulation]);

  useFrame((_, delta) => {
    if (simulation === null || isSettled.current) return;

    // Frames render on demand, so the first delta spans the whole idle time
    const dt = Math.min(delta, ANGLE_DAMPING_MAX_DELTA);
    const arrivals = simulation.tracks.map((track) =>
      track.approach(TRACK_LAYING_SPEED * dt),
    );

    isSettled.current = arrivals.every(Boolean);

    for (const { group, instance, deformer } of simulation.deformed) {
      deformer.deform();
      // geometry ids follow the order of the items
      batchRefs.current[group]!.setGeometryAt(instance, deformer.geometry);
    }

    invalidate();
    sceneChangeEvent.dispatch();
  });

  return { groups: simulation?.groups ?? groups, batchRefs };
}
