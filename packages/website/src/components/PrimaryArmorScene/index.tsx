import { memo, useRef } from "react";
import { Group } from "three";
import { useArmorPlates } from "../../hooks/useArmorPlates";
import { useConsumable } from "../../hooks/useConsumable";
import { useDuelModels } from "../../hooks/useDuelModels";
import { useDuelModules } from "../../hooks/useDuelModules";
import { useTankTransform } from "../../hooks/useTankTransform";
import { toThreeVector } from "../../three/toThreeVector";
import { PrimaryArmorSceneComponent } from "../PrimaryArmorSceneComponent";

export const PrimaryArmorScene = memo(() => {
  const turretContainer = useRef<Group>(null!);
  const gunContainer = useRef<Group>(null!);
  const protagonist = useDuelModules("protagonist");
  const models = useDuelModels("protagonist");
  const hullOrigin = toThreeVector(models.track.origin);
  const turretOrigin = toThreeVector(models.tank.turret_origin);
  const gunOrigin = toThreeVector(models.turret.gun_origin);
  const isDynamicArmorActive = useConsumable("protagonist", 73);

  const hiddenState = isDynamicArmorActive ? "state_01" : "state_00";
  const plates = useArmorPlates(hiddenState);

  useTankTransform(
    protagonist.track,
    protagonist.turret,
    turretContainer,
    gunContainer,
  );

  return (
    <>
      <group position={hullOrigin}>
        <PrimaryArmorSceneComponent plates={plates.hull.primary} />
      </group>

      <group ref={turretContainer}>
        <group position={hullOrigin}>
          <group position={turretOrigin}>
            <PrimaryArmorSceneComponent plates={plates.turret.primary} />
          </group>
        </group>

        <group ref={gunContainer}>
          <group position={hullOrigin}>
            <group position={turretOrigin.clone().add(gunOrigin)}>
              <PrimaryArmorSceneComponent plates={plates.gun.primary} />
            </group>
          </group>
        </group>
      </group>
    </>
  );
});
