import { useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { PerspectiveCamera, Vector3 } from "three";
import { Pose, poseEvent } from "../../core/blitzkit/pose";
import { OrbitRig } from "../../core/three/orbitRig";
import { getDuelModels } from "../../hooks/useDuelModels";
import {
  CAMERA_SWING_HORIZONTAL_AMPLITUDE,
  CAMERA_SWING_HORIZONTAL_FREQUENCY,
  CAMERA_SWING_VERTICAL_AMPLITUDE,
  CAMERA_SWING_VERTICAL_FREQUENCY,
  FOV,
  INITIAL_CAMERA_PHI,
  INITIAL_CAMERA_R,
  INITIAL_CAMERA_THETA,
  MAX_CAMERA_R,
  MIN_CAMERA_R,
} from "../../config/camera";
import { Tankopedia } from "../../stores/tankopedia";
import { limitGunAim } from "../../tankopedia/limitGunAim";
import { resolveTankOrigins } from "../../tankopedia/resolveTankOrigins";
import { DuelSide } from "../../types/duelSide";
import type { Orbit } from "../../types/orbit";
import { CanvasSmallestDimensionFov } from "../CanvasSmallestDimensionFov";

const poseDistances: Record<Pose, number> = {
  [Pose.HullDown]: 15,
  [Pose.FaceHug]: 5,
  [Pose.Default]: -1,
};

interface ControlsProps {
  autoRotate?: boolean;
  zoomable?: boolean;
  enableRotate?: boolean;
}

function createHomeOrbit() {
  const origins = resolveTankOrigins(getDuelModels(DuelSide.Protagonist));

  return {
    angles: { phi: INITIAL_CAMERA_PHI, theta: INITIAL_CAMERA_THETA },
    r: INITIAL_CAMERA_R,
    center: new Vector3(0, origins.pivot.y * 0.5, 0),
  } satisfies Orbit;
}

export function CanvasControl({
  autoRotate = true,
  zoomable = true,
  enableRotate = true,
}: ControlsProps) {
  const camera = useThree((state) => state.camera as PerspectiveCamera);
  const canvas = useThree((state) => state.gl.domElement);
  const disturbed = Tankopedia.use((state) => state.disturbed);

  const rig = useMemo(() => {
    const home = createHomeOrbit();

    return new OrbitRig(camera, home, MIN_CAMERA_R, MAX_CAMERA_R);
  }, [camera]);

  const disturb = useCallback(() => {
    Tankopedia.mutate((draft) => {
      draft.disturbed = true;
    });
  }, []);

  useFrame((_, delta) => rig.update(delta));

  useEffect(() => {
    camera.fov = FOV;
    camera.updateProjectionMatrix();
  }, [camera]);

  useEffect(() => {
    const disconnect = rig.connect(canvas, {
      rotatable: enableRotate,
      zoomable,
    });

    return disconnect;
  }, [rig, canvas, enableRotate, zoomable]);

  useEffect(() => {
    canvas.addEventListener("pointerdown", disturb);

    return () => {
      canvas.removeEventListener("pointerdown", disturb);
    };
  }, [canvas, disturb]);

  useEffect(() => {
    function handlePoseEvent(event: Pose) {
      disturb();

      const protagonistModels = getDuelModels(DuelSide.Protagonist);
      const antagonistModels = getDuelModels(DuelSide.Antagonist);
      const protagonistOrigins = resolveTankOrigins(protagonistModels);
      const antagonistGunHeight =
        protagonistModels.track.origin!.y +
        antagonistModels.tank.turret_origin!.y +
        antagonistModels.turret.gun_origin!.y;

      switch (event) {
        case Pose.HullDown: {
          const [pitch] = limitGunAim(-Infinity, 0);
          const position = protagonistOrigins.pivot
            .clone()
            .add(
              new Vector3(
                0,
                poseDistances[event] * Math.sin(pitch),
                poseDistances[event] * -Math.cos(pitch),
              ),
            );
          const target = new Vector3(0, antagonistGunHeight, 0);

          rig.aim(position, target);

          break;
        }

        case Pose.FaceHug: {
          const [pitch] = limitGunAim(0, 0);
          const position = protagonistOrigins.pivot
            .clone()
            .add(
              new Vector3(
                0,
                poseDistances[event] * Math.sin(pitch),
                poseDistances[event] * -Math.cos(pitch),
              ),
            );
          const target = protagonistOrigins.pivot
            .clone()
            .add(
              new Vector3(
                0,
                0.5 * poseDistances[event] * Math.sin(pitch),
                0.5 * poseDistances[event] * -Math.cos(pitch),
              ),
            );

          rig.aim(position, target);

          break;
        }

        case Pose.Default: {
          rig.home = createHomeOrbit();
          rig.reset();
          break;
        }
      }
    }

    poseEvent.on(handlePoseEvent);

    return () => {
      poseEvent.off(handlePoseEvent);
    };
  }, [rig, disturb]);

  return (
    <>
      <CanvasSmallestDimensionFov />

      {autoRotate && !disturbed && <Swing rig={rig} />}
    </>
  );
}

interface SwingProps {
  rig: OrbitRig;
}

function Swing({ rig }: SwingProps) {
  const clock = useThree((state) => state.clock);
  const t0 = useRef(0);

  useEffect(() => {
    t0.current = clock.getElapsedTime();
  }, [clock]);

  useFrame(() => {
    // a pose disturbs the scene and places the camera in the same tick, so the
    // frame before this unmounts would otherwise undo it
    if (Tankopedia.state.disturbed) return;

    const t = 2 * Math.PI * (clock.elapsedTime - t0.current);

    rig.orbit.angles.phi =
      INITIAL_CAMERA_PHI +
      CAMERA_SWING_VERTICAL_AMPLITUDE *
        Math.sin(CAMERA_SWING_VERTICAL_FREQUENCY * t);
    rig.orbit.angles.theta =
      INITIAL_CAMERA_THETA +
      CAMERA_SWING_HORIZONTAL_AMPLITUDE *
        Math.sin(CAMERA_SWING_HORIZONTAL_FREQUENCY * t);

    rig.snap();
  });

  return null;
}
