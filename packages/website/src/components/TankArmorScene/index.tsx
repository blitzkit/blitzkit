import { invalidate } from "@react-three/fiber";
import { uniq } from "lodash-es";
import { memo, useEffect, useRef } from "react";
import { Group } from "three";
import { TANKOPEDIA_SANDBOX_TAB_CONFIGS } from "../../config/tankopediaSandboxTabConfigs";
import { useArmorPlates } from "../../hooks/useArmorPlates";
import { useConsumable } from "../../hooks/useConsumable";
import { useDuelModels } from "../../hooks/useDuelModels";
import { useDuelModules } from "../../hooks/useDuelModules";
import { useGunClip } from "../../hooks/useGunClip";
import { useTankDrag } from "../../hooks/useTankDrag";
import { useTankModules } from "../../hooks/useTankModules";
import { useTankTransform } from "../../hooks/useTankTransform";
import { Tankopedia } from "../../stores/tankopedia";
import { TankopediaPersistent } from "../../stores/tankopediaPersistent";
import type { TankopediaSandboxTab } from "../../stores/tankopediaPersistent/constants";
import { resolveTankOrigins } from "../../tankopedia/resolveTankOrigins";
import { DuelSide } from "../../types/duelSide";
import { ModuleKind } from "../../types/modules";
import type { ThicknessRange } from "../../types/tankArmor";
import { TankArmorSection } from "../TankArmorSection";

interface TankArmorSceneProps {
  tab: TankopediaSandboxTab.StaticArmor | TankopediaSandboxTab.Modules;
  thicknessRange: ThicknessRange;
  thicknessCoefficient: number;
  hasModules: boolean;
}

// the armor plates and modules of the static armor and modules sandbox tabs,
// which differ only by their entries in TANKOPEDIA_SANDBOX_TAB_CONFIGS
export const TankArmorScene = memo<TankArmorSceneProps>(
  ({ tab, thicknessRange, thicknessCoefficient, hasModules }) => {
    const tabConfig = TANKOPEDIA_SANDBOX_TAB_CONFIGS[tab];
    const hideTankModelUnderArmor = TankopediaPersistent.use(
      (state) => state.hideTankModelUnderArmor,
    );
    let config = tabConfig.armor!;

    if (hideTankModelUnderArmor && tabConfig.armorWithoutTank !== undefined) {
      config = tabConfig.armorWithoutTank;
    }

    const turretContainer = useRef<Group>(null!);
    const gunContainer = useRef<Group>(null!);

    const protagonist = useDuelModules(DuelSide.Protagonist);
    const models = useDuelModels(DuelSide.Protagonist);
    const origins = resolveTankOrigins(models);

    const isDynamicArmorActive = useConsumable(DuelSide.Protagonist, 73);
    const plates = useArmorPlates(
      isDynamicArmorActive ? "state_00" : "state_01",
    );
    const modules = useTankModules(hasModules);
    const gunClip = useGunClip();

    const armorLayers = Tankopedia.use((state) => state.armorLayers);

    const handleHullPointerDown = useTankDrag({});
    const handleTurretPointerDown = useTankDrag({ yaw: true });
    const handleGunPointerDown = useTankDrag({ yaw: true, pitch: true });

    useTankTransform(
      protagonist.track,
      protagonist.turret,
      turretContainer,
      gunContainer,
    );

    useEffect(() => {
      const { hull, turret, gun } = modules;
      const kinds = [...hull, ...turret, ...gun].map(({ kind }) => kind);

      Tankopedia.mutate((draft) => {
        // armor is drawn from the collision meshes, not the modules model
        draft.moduleKinds = uniq([ModuleKind.Armor, ...kinds]);
      });
    }, [modules]);

    // r3f doesn't request a frame when objects are removed
    useEffect(() => {
      // TODO: remove all invalidates and reintroduce them one by one to reduce their count
      invalidate();
    }, [armorLayers]);

    return (
      <>
        <TankArmorSection
          config={config}
          thicknessRange={thicknessRange}
          thicknessCoefficient={thicknessCoefficient}
          plates={plates.hull}
          platesOrigin={origins.hull}
          modules={modules.hull}
          onPointerDown={handleHullPointerDown}
        />

        <group ref={turretContainer}>
          <TankArmorSection
            config={config}
            thicknessRange={thicknessRange}
            thicknessCoefficient={thicknessCoefficient}
            plates={plates.turret}
            platesOrigin={origins.hull.clone().add(origins.turret)}
            modules={modules.turret}
            onPointerDown={handleTurretPointerDown}
          />

          <group ref={gunContainer}>
            <TankArmorSection
              config={config}
              thicknessRange={thicknessRange}
              thicknessCoefficient={thicknessCoefficient}
              plates={plates.gun}
              platesOrigin={origins.pivot}
              modules={modules.gun}
              clip={config.clipGun && !hasModules ? gunClip : undefined}
              onPointerDown={handleGunPointerDown}
            />
          </group>
        </group>
      </>
    );
  },
);
