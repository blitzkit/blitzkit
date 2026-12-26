import { memo, useRef } from "react";
import { Group } from "three";
import { useArmorPlates } from "../../hooks/useArmorPlates";
import { useConsumable } from "../../hooks/useConsumable";
import { useDuelModels } from "../../hooks/useDuelModels";
import { resolveTankOrigins } from "../../tankopedia/resolveTankOrigins";
import { useDuelModules } from "../../hooks/useDuelModules";
import { useTankTransform } from "../../hooks/useTankTransform";
import { DuelSide } from "../../types/duelSide";
import { PrimaryArmorSceneComponent } from "../PrimaryArmorSceneComponent";

export const PrimaryArmorScene = memo(() => {
  const turretContainer = useRef<Group>(null!);
  const gunContainer = useRef<Group>(null!);
  const protagonist = useDuelModules(DuelSide.Protagonist);
  const models = useDuelModels(DuelSide.Protagonist);
  const origins = resolveTankOrigins(models);
  const isDynamicArmorActive = useConsumable(DuelSide.Protagonist, 73);

  const hiddenState = isDynamicArmorActive ? "state_00" : "state_01";
  const plates = useArmorPlates(hiddenState);

  useTankTransform(
    protagonist.track,
    protagonist.turret,
    turretContainer,
    gunContainer,
  );

  return (
    <>
      <group position={origins.hull}>
        <PrimaryArmorSceneComponent plates={plates.hull.primary} />
      </group>

      <group ref={turretContainer}>
        <group position={origins.hull}>
          <group position={origins.turret}>
            <PrimaryArmorSceneComponent plates={plates.turret.primary} />
          </group>
        </group>

        <group ref={gunContainer}>
          <group position={origins.hull}>
            <group position={origins.turret.clone().add(origins.gun)}>
              <PrimaryArmorSceneComponent plates={plates.gun.primary} />
            </group>
          </group>
        </group>
      </group>
    </>
  );
});
