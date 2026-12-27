import { useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { Vector3, type Group } from "three";
import { degToRad } from "three/src/math/MathUtils.js";
import {
  TRAVERSE_TOY_CAMERA_HEIGHT,
  TRAVERSE_TOY_HULL_COVERAGE,
} from "../../config/traverseToy";
import { tankTransform } from "../../core/blitzkit/tankTransform";
import { measureNodes } from "../../core/three/measureNodes";
import { toThreeVector } from "../../three/toThreeVector";
import { useDuelModel } from "../../hooks/useDuelModel";
import { useDuelModules } from "../../hooks/useDuelModules";
import { useModelNodes } from "../../hooks/useModelNodes";
import { DuelSide } from "../../types/duelSide";
import { SmartCanvas } from "../SmartCanvas";
import { TankopediaToyModel } from "../TankopediaToyModel";

const TWO_LAPS = 4 * Math.PI;

interface TankopediaTraverseCanvasProps {
  isTurretless: boolean;
  // Degrees per second
  hullSpeed: number;
  // Degrees per second, relative to the hull
  turretSpeed: number;
  // Gets where the gun points every frame, in radians from the front over 2 laps
  onTurn: (yaw: number) => void;
}

export function TankopediaTraverseCanvas(props: TankopediaTraverseCanvasProps) {
  return (
    <SmartCanvas
      orthographic
      camera={{
        position: [0, TRAVERSE_TOY_CAMERA_HEIGHT, 0],
        rotation: [-Math.PI / 2, 0, 0],
      }}
    >
      <Suspense fallback={null}>
        <Content {...props} />
      </Suspense>
    </SmartCanvas>
  );
}

function Content({
  isTurretless,
  hullSpeed,
  turretSpeed,
  onTurn,
}: TankopediaTraverseCanvasProps) {
  const hullContainer = useRef<Group>(null!);
  const turretContainer = useRef<Group>(null!);
  const hullYaw = useRef(0);
  const turretYaw = useRef(0);
  const isResuming = useRef(true);

  const camera = useThree((state) => state.camera);
  const width = useThree((state) => state.size.width);
  const height = useThree((state) => state.size.height);
  const invalidate = useThree((state) => state.invalidate);

  const model = useDuelModel(DuelSide.Protagonist);
  const { track, turret } = useDuelModules(DuelSide.Protagonist);
  const nodes = useModelNodes();

  const hullNodes = useMemo(
    () => [...nodes.hull, ...nodes.wheels, ...nodes.tracks],
    [nodes],
  );
  const turretNodes = useMemo(
    () => [...nodes.turret, ...nodes.gun, ...nodes.mask],
    [nodes],
  );
  const center = useMemo(() => {
    // The hull turns around the model's origin
    if (isTurretless) return new Vector3();

    const hullOrigin = toThreeVector(model.tracks[track.id].origin);

    return toThreeVector(model.turret_origin).add(hullOrigin);
  }, [isTurretless, model, track]);
  const hullDiagonal = useMemo(() => {
    const { min, max } = measureNodes(hullNodes);

    return Math.hypot(max.x - min.x, max.z - min.z);
  }, [hullNodes]);

  useLayoutEffect(() => {
    if (width === 0 || height === 0) return;

    camera.zoom =
      (TRAVERSE_TOY_HULL_COVERAGE * Math.min(width, height)) / hullDiagonal;
    camera.updateProjectionMatrix();

    invalidate();
  }, [camera, width, height, hullDiagonal, invalidate]);

  useEffect(() => {
    invalidate();
  }, [hullSpeed, turretSpeed, model, track, turret, invalidate]);

  useEffect(() => {
    function handleVisibilityChange() {
      if (document.hidden) isResuming.current = true;
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  useFrame((_, delta) => {
    const isTurning = hullSpeed !== 0 || turretSpeed !== 0;
    // The first frame after a pause has a delta that spans all of it
    const dt = isResuming.current ? 0 : delta;

    isResuming.current = !isTurning;

    hullYaw.current = (hullYaw.current + degToRad(hullSpeed) * dt) % TWO_LAPS;
    turretYaw.current =
      (turretYaw.current + degToRad(turretSpeed) * dt) % TWO_LAPS;

    const { turretPosition, turretRotation } = tankTransform(
      model,
      track.id,
      turret.id,
      0,
      turretYaw.current,
    );

    hullContainer.current.rotation.y = hullYaw.current;
    turretContainer.current.position.copy(turretPosition);
    turretContainer.current.rotation.copy(turretRotation);

    onTurn((hullYaw.current + turretYaw.current) % TWO_LAPS);

    // Only this canvas; the global `invalidate` would keep the sandbox rendering
    if (isTurning) invalidate();
  });

  return (
    <group ref={hullContainer}>
      <group position={[-center.x, 0, -center.z]}>
        <TankopediaToyModel nodes={hullNodes} />

        <group ref={turretContainer}>
          <TankopediaToyModel nodes={turretNodes} highlighted />
        </group>
      </group>
    </group>
  );
}
