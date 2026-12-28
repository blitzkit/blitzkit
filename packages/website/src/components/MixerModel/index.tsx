import { useThree, type ThreeEvent } from "@react-three/fiber";
import type { QuicklimeEvent } from "quicklime";
import { useCallback, useEffect, useRef } from "react";
import { Group, Vector2 } from "three";
import { api } from "../../api/dynamic";
import { jsxTree } from "../../core/blitzkit/jsxTree";
import {
  smoothedModelTransformEvent,
  targetModelTransformEvent,
  type ModelTransformEventData,
} from "../../core/blitzkit/modelTransform";
import { controlsEnabledEvent } from "../../core/controlsEnabled";
import { sceneChangeEvent } from "../../core/three/sceneChange";
import { useModel } from "../../hooks/useModel";
import { Mixer } from "../../stores/mixer";

const modelDefinitions = await api.models();

// TODO: combine this and others with tank model or at least find a mutual way to handle tank assembly
export function MixerModel() {
  const canvas = useThree((state) => state.gl.domElement);

  const turretGroup = useRef<Group>(null!);
  const gunGroup = useRef<Group>(null!);

  const hull = Mixer.use((state) => state.hull);
  const turret = Mixer.use((state) => state.turret);
  const gun = Mixer.use((state) => state.gun);
  const mask = Mixer.use((state) => state.mask);

  const hullGltf = useModel(hull.id);
  const turretGltf = useModel(turret.tank.id);
  const gunGltf = useModel(gun.tank.id);
  const maskGltf = useModel(mask.tank.id);

  const hullNodes = Object.values(hullGltf.nodes);
  const turretNodes = Object.values(turretGltf.nodes);
  const gunNodes = Object.values(gunGltf.nodes);
  const maskNodes = Object.values(maskGltf.nodes);

  const tankModel = modelDefinitions.models[hull.id];
  const trackModel = tankModel.tracks[hull.tracks.at(-1)!.id];

  const turretTankModel = modelDefinitions.models[turret.tank.id];
  const turretTrackModel =
    turretTankModel.tracks[turret.tank.tracks.at(-1)!.id];
  const turretModel = turretTankModel.turrets[turret.turret.id];

  const gunTankModel = modelDefinitions.models[gun.tank.id];
  const gunTrackModel = gunTankModel.tracks[gun.tank.tracks.at(-1)!.id];
  const gunTurretModel = gunTankModel.turrets[gun.turret.id];
  const gunModel = gunTurretModel.guns[gun.gun.id];

  const maskTankModel = modelDefinitions.models[mask.tank.id];
  const maskTrackModel = maskTankModel.tracks[mask.tank.tracks.at(-1)!.id];
  const maskTurretModel = maskTankModel.turrets[mask.turret.id];
  const maskGunModel = maskTurretModel.guns[mask.gun.id];

  const pointer = useRef(new Vector2());
  const delta = useRef(new Vector2());
  const enablePitchRotation = useRef(true);

  const handlePointerDown = useCallback((event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();

    controlsEnabledEvent.dispatch(false);
    pointer.current.set(event.clientX, event.clientY);

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
  }, []);
  const handlePointerMove = useCallback((event: PointerEvent) => {
    const bounds = canvas.getBoundingClientRect();

    delta.current.set(event.clientX, event.clientY).sub(pointer.current);
    pointer.current.set(event.clientX, event.clientY);

    targetModelTransformEvent.dispatch({
      pitch:
        targetModelTransformEvent.last!.pitch -
        (enablePitchRotation.current
          ? delta.current.y * (Math.PI / bounds.height)
          : 0),
      yaw:
        targetModelTransformEvent.last!.yaw +
        delta.current.x * (Math.PI / bounds.width),
    });
  }, []);
  const handlePointerUp = useCallback(() => {
    controlsEnabledEvent.dispatch(true);

    window.removeEventListener("pointermove", handlePointerMove);
    window.removeEventListener("pointerup", handlePointerUp);
  }, []);

  useEffect(() => sceneChangeEvent.dispatch(), [hull, turret, gun, mask]);

  useEffect(() => {
    function handleModelTransform(
      event: QuicklimeEvent<ModelTransformEventData>,
    ) {
      turretGroup.current.rotation.y = event.data.yaw;
      gunGroup.current.rotation.x = event.data.pitch;
    }

    smoothedModelTransformEvent.on(handleModelTransform);

    return () => {
      smoothedModelTransformEvent.off(handleModelTransform);
    };
  }, []);

  return (
    <>
      {hullNodes.map((node) => {
        const isHull = node.name === "hull";
        const isWheel = node.name.startsWith("chassis_wheel_");
        const isTrack = node.name.startsWith("chassis_track_");
        const isVisible = isHull || isWheel || isTrack;

        if (!isVisible) return null;

        return jsxTree(node, {
          mesh(_, props, key) {
            return <mesh {...props} key={key} castShadow receiveShadow />;
          },
        });
      })}

      <group
        ref={turretGroup}
        rotation={[0, smoothedModelTransformEvent.last!.yaw, 0]}
        position={[
          tankModel.turret_origin!.x + trackModel.origin!.x,
          tankModel.turret_origin!.y + trackModel.origin!.y,
          tankModel.turret_origin!.z + trackModel.origin!.z,
        ]}
      >
        <group
          position={[
            -turretTankModel.turret_origin!.x - turretTrackModel.origin!.x,
            -turretTankModel.turret_origin!.y - turretTrackModel.origin!.y,
            -turretTankModel.turret_origin!.z - turretTrackModel.origin!.z,
          ]}
        >
          {turretNodes.map((node) => {
            const isCurrentTurret =
              node.name ===
              `turret_${turretModel.model_id.toString().padStart(2, "0")}`;
            const isVisible = isCurrentTurret;

            if (!isVisible) return null;

            return jsxTree(node, {
              mesh(_, props, key) {
                return (
                  <mesh
                    {...props}
                    key={key}
                    castShadow
                    receiveShadow
                    onPointerDown={(event) => {
                      enablePitchRotation.current = false;
                      handlePointerDown(event);
                    }}
                  />
                );
              },
            });
          })}

          <group
            ref={gunGroup}
            rotation={[smoothedModelTransformEvent.last!.pitch, 0, 0]}
            position={[
              turretTankModel.turret_origin!.x +
                turretTrackModel.origin!.x +
                turretModel.gun_origin!.x,
              turretTankModel.turret_origin!.y +
                turretTrackModel.origin!.y +
                turretModel.gun_origin!.y,
              turretTankModel.turret_origin!.z +
                turretTrackModel.origin!.z +
                turretModel.gun_origin!.z,
            ]}
          >
            <group
              position={[
                -maskTankModel.turret_origin!.x -
                  maskTrackModel.origin!.x -
                  maskTurretModel.gun_origin!.x,
                -maskTankModel.turret_origin!.y -
                  maskTrackModel.origin!.y -
                  maskTurretModel.gun_origin!.y,
                -maskTankModel.turret_origin!.z -
                  maskTrackModel.origin!.z -
                  maskTurretModel.gun_origin!.z,
              ]}
            >
              {maskNodes.map((node) => {
                const isCurrentMantlet =
                  node.name ===
                  `gun_${maskGunModel.model_id.toString().padStart(2, "0")}_mask`;
                // const isCurrentGun =
                //   node.name ===
                //   `gun_${gunModel.model_id.toString().padStart(2, "0")}`;
                const isVisible = isCurrentMantlet;

                if (!isVisible) return null;

                return jsxTree(node, {
                  mesh(_, props, key) {
                    return (
                      <mesh
                        {...props}
                        key={key}
                        castShadow
                        receiveShadow
                        onPointerDown={(event) => {
                          enablePitchRotation.current = true;
                          handlePointerDown(event);
                        }}
                      />
                    );
                  },
                });
              })}
            </group>

            <group
              position={[
                -gunTankModel.turret_origin!.x -
                  gunTrackModel.origin!.x -
                  gunTurretModel.gun_origin!.x,
                -gunTankModel.turret_origin!.y -
                  gunTrackModel.origin!.y -
                  gunTurretModel.gun_origin!.y,
                -gunTankModel.turret_origin!.z -
                  gunTrackModel.origin!.z -
                  gunTurretModel.gun_origin!.z,
              ]}
            >
              {gunNodes.map((node) => {
                // const isCurrentMantlet =
                //   node.name ===
                //   `gun_${gunModel.model_id.toString().padStart(2, "0")}_mask`;
                const isCurrentGun =
                  node.name ===
                  `gun_${gunModel.model_id.toString().padStart(2, "0")}`;
                const isVisible = isCurrentGun;

                if (!isVisible) return null;

                return jsxTree(node, {
                  mesh(_, props, key) {
                    return (
                      <mesh
                        {...props}
                        key={key}
                        castShadow
                        receiveShadow
                        onPointerDown={(event) => {
                          enablePitchRotation.current = true;
                          handlePointerDown(event);
                        }}
                      />
                    );
                  },
                });
              })}
            </group>
          </group>
        </group>
      </group>
    </>
  );
}
