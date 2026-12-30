import { invalidate, useFrame } from "@react-three/fiber";
import { memo, Suspense, useEffect, useMemo, useRef } from "react";
import type { Group, Object3D } from "three";
import { degToRad } from "three/src/math/MathUtils.js";
import { targetModelTransformEvent } from "../../core/blitzkit/modelTransform";
import { dampAngles } from "../../core/three/dampAngles";
import { useDuelModels } from "../../hooks/useDuelModels";
import { useModelNodes } from "../../hooks/useModelNodes";
import { DuelSide } from "../../types/duelSide";
import { SmartCanvas } from "../SmartCanvas";
import { TankopediaToyModel } from "../TankopediaToyModel";

const ZOOM = 32;

export const TankopediaFlexibilityCanvas = memo(() => {
  return (
    <SmartCanvas
      orthographic
      camera={{ zoom: ZOOM, rotation: [0, Math.PI / 2, 0] }}
      style={{ pointerEvents: "none" }}
    >
      <Suspense fallback={null}>
        <Content />
      </Suspense>
      <CameraPositioner />
    </SmartCanvas>
  );
});

function CameraPositioner() {
  useFrame(({ camera, gl: { domElement } }) => {
    const { width } = domElement.getBoundingClientRect();
    camera.position.set(10, 0, -width / ZOOM / 6);
  });

  return null;
}

function Content() {
  const hullWrapper = useRef<Group>(null);
  const gunWrapper = useRef<Group>(null);
  const transform = useRef({ pitch: 0, yaw: 0 });

  const models = useDuelModels(DuelSide.Protagonist);

  const nodes = useModelNodes();

  const bodyNodes = useMemo(
    () => [...nodes.hull, ...nodes.wheels, ...nodes.tracks],
    [nodes],
  );
  const gunNodes = useMemo(() => [...nodes.gun, ...nodes.mask], [nodes]);

  // baked-in turret mount tilt, applied as a static base rotation so the live
  // gun pitch composes on top of it
  const initialTurretPitch = -degToRad(
    models.tank.initial_turret_rotation?.pitch ?? 0,
  );

  useEffect(() => {
    function handle() {
      invalidate();
    }

    handle();
    targetModelTransformEvent.on(handle);

    return () => {
      targetModelTransformEvent.off(handle);
    };
  }, []);

  // the sandbox canvas stops rendering while it is off screen, so this one
  // eases its own copy instead of following the smoothed transform
  useFrame((_, delta) => {
    if (gunWrapper.current === null || hullWrapper.current === null) return;

    const moved = dampAngles(
      transform.current,
      targetModelTransformEvent.last!,
      delta,
    );

    if (!moved) return;

    gunWrapper.current.rotation.x = transform.current.pitch;
    hullWrapper.current.rotation.y = -transform.current.yaw;

    invalidate();
  });

  const origin = models.turret.gun_origin!;

  return (
    <>
      <group ref={hullWrapper} position={[0, 0, -origin.z]}>
        <group position={[0, 0, origin.z]}>
          <ModelChunk nodes={bodyNodes} />
        </group>
      </group>

      <group
        position={[0, -origin.y, -origin.z]}
        rotation={[initialTurretPitch, 0, 0]}
      >
        <group position={[0, origin.y, origin.z]}>
          <ModelChunk nodes={nodes.turret} />

          <group ref={gunWrapper}>
            <ModelChunk nodes={gunNodes} highlighted />
          </group>
        </group>
      </group>
    </>
  );
}

interface ModelChunkProps {
  nodes: Object3D[];
  highlighted?: boolean;
}

function ModelChunk({ nodes, highlighted }: ModelChunkProps) {
  const models = useDuelModels(DuelSide.Protagonist);

  const originZ = models.tank.turret_origin!.z + models.turret.gun_origin!.z;
  const originY = models.tank.turret_origin!.y + models.turret.gun_origin!.y;

  return (
    <group position={[0, -originY, -originZ]}>
      <TankopediaToyModel nodes={nodes} highlighted={highlighted} />
    </group>
  );
}
