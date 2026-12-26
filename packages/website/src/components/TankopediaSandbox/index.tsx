import { Suspense, useEffect, useMemo, useRef } from "react";
import { api } from "../../api/dynamic";
import { DEFAULT_EQUALIZER } from "../../config/equalizer";
import { applyPitchYawLimits } from "../../core/blitz/applyPitchYawLimits";
import { modelTransformEvent } from "../../core/blitzkit/modelTransform";
import { Pose, poseEvent } from "../../core/blitzkit/pose";
import { withErrorWrapper } from "../../hocs/withErrorWrapper";
import { withLocale } from "../../hocs/withLocale";
import { useCharacteristic } from "../../hooks/useCharacteristic";
import { useDuelModelPart } from "../../hooks/useDuelModelPart";
import { useDuelModule } from "../../hooks/useDuelModule";
import { useMounted } from "../../hooks/useMounted";
import { Tankopedia } from "../../stores/tankopedia";
import { TankopediaPersistent } from "../../stores/tankopediaPersistent";
import { TankopediaSandboxTab } from "../../stores/tankopediaPersistent/constants";
import { limitGunAim } from "../../tankopedia/limitGunAim";
import { DuelSide } from "../../types/duelSide";
import type { ThicknessRange } from "../../types/tankArmor";
import { ArmorPlateDisplay } from "../ArmorPlateDisplay";
import { CanvasAutoClear } from "../CanvasAutoClear";
import { CanvasControl } from "../CanvasControl";
import { InitialCameraAligner } from "../InitialCameraAligner";
import { Lighting } from "../Lighting";
import { SceneProps } from "../SceneProps";
import { ShotCard } from "../ShotCard";
import { SmartCanvas } from "../SmartCanvas";
import { TankArmorScene } from "../TankArmorScene";
import { TankDynamicArmor } from "../TankDynamicArmor";
import { TankModel } from "../TankModel";
import { TankopediaAntagonistControl } from "../TankopediaAntagonistControl";
import { TankopediaFullscreen } from "../TankopediaFullscreen";
import { TankopediaModulesLegend } from "../TankopediaModulesLegend";
import { TankopediaModulesSign } from "../TankopediaModulesSign";
import { TankopediaOptions } from "../TankopediaOptions";
import { TankopediaQuickInputs } from "../TankopediaQuickInputs";
import { TankopediaRendererDebug } from "../TankopediaRendererDebug";
import { TankopediaSkinSwitcher } from "../TankopediaSkinSwitcher";
import { TankSandboxLoader } from "../TankSandboxLoader";
import { TankStaticArmor } from "../TankStaticArmor";
import { Thicknesses } from "../Thicknesses";
import styles from "./index.module.css";

const tanks = await api.tanks();

interface TankopediaSandboxProps {
  id: number;
  hasModules: boolean;
}

export const TankopediaSandbox = withErrorWrapper(
  withLocale<TankopediaSandboxProps>(Sandbox),
);

function Sandbox({ id, hasModules }: TankopediaSandboxProps) {
  const protagonistTank = tanks.tanks[id];

  Tankopedia.useInitialization(() => protagonistTank, import.meta.env.SSR);

  const equalize = Tankopedia.use((state) => state.environment.equalize);
  const showControls = Tankopedia.use((state) => state.showControls);
  const rendererDebug = TankopediaPersistent.use(
    (state) => state.rendererDebug,
  );
  const mounted = useMounted();
  const wrapper = useRef<HTMLDivElement>(null);
  const cavity = useRef<HTMLDivElement>(null!);
  const canvas = useRef<HTMLCanvasElement>(null!);

  const turretModule = useDuelModule(DuelSide.Protagonist, "turret");
  const gunModule = useDuelModule(DuelSide.Protagonist, "gun");

  const turret = useDuelModelPart(DuelSide.Protagonist, "turret");
  const gun = useDuelModelPart(DuelSide.Protagonist, "gun");
  const tab = Tankopedia.use((state) => state.loaders.tab.loaded);

  const thicknessCoefficient = useCharacteristic(
    DuelSide.Protagonist,
    "_armor_thickness_coefficient",
  ) as number;
  const depressionBonus = useCharacteristic(
    DuelSide.Protagonist,
    "_pitch_limit_down_bonus",
  ) as number;
  const elevationBonus = useCharacteristic(
    DuelSide.Protagonist,
    "_pitch_limit_up_bonus",
  ) as number;
  const antagonistPenetration = useCharacteristic(
    DuelSide.Antagonist,
    "penetration",
  ) as number;

  const thicknessRange = useMemo(() => {
    const entries = Object.values(tanks.tanks);
    const filtered = entries.filter(
      (thisTank) => thisTank.tier === protagonistTank.tier,
    );
    const value =
      (filtered.reduce((accumulator, thisTank) => {
        return (
          accumulator +
          thisTank.turrets.at(-1)!.guns.at(-1)!.shells[0].penetration!.near *
            ((equalize ? thisTank.equalizer : undefined) ?? DEFAULT_EQUALIZER)
              .penetration
        );
      }, 0) /
        filtered.length) *
      (3 / 4);

    return { value } satisfies ThicknessRange;
  }, [equalize]);

  function handlePointerDown() {
    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
  }
  function handlePointerMove(event: PointerEvent) {
    event.preventDefault();
  }
  function handlePointerUp(event: PointerEvent) {
    event.preventDefault();

    window.removeEventListener("pointermove", handlePointerMove);
    window.removeEventListener("pointerup", handlePointerUp);
  }

  useEffect(() => {
    function handlePoseEvent(pose: Pose) {
      switch (pose) {
        case Pose.HullDown: {
          const [pitch, yaw] = limitGunAim(-Infinity, 0);

          modelTransformEvent.dispatch({ pitch, yaw });

          break;
        }

        case Pose.FaceHug: {
          const [pitch, yaw] = limitGunAim(Infinity, 0);

          modelTransformEvent.dispatch({ pitch, yaw });

          break;
        }

        case Pose.Default: {
          const [pitch, yaw] = limitGunAim(0, 0);

          modelTransformEvent.dispatch({ pitch, yaw });

          break;
        }
      }
    }

    poseEvent.on(handlePoseEvent);

    return () => {
      poseEvent.off(handlePoseEvent);
    };
  }, []);

  const previousLimits = useRef({
    gun,
    turret,
    depressionBonus,
    elevationBonus,
  });

  useEffect(() => {
    const { pitch: lastPitch, yaw: lastYaw } = modelTransformEvent.last!;
    const previous = previousLimits.current;

    const [previousLowest] = applyPitchYawLimits(
      -Infinity,
      lastYaw,
      previous.gun.pitch!,
      previous.turret.yaw,
      previous.depressionBonus,
      previous.elevationBonus,
    );
    const [previousHighest] = applyPitchYawLimits(
      Infinity,
      lastYaw,
      previous.gun.pitch!,
      previous.turret.yaw,
      previous.depressionBonus,
      previous.elevationBonus,
    );

    // a gun resting on a limit follows that limit as it moves
    let targetPitch = lastPitch;

    if (lastPitch <= previousLowest) {
      targetPitch = -Infinity;
    } else if (lastPitch >= previousHighest) {
      targetPitch = Infinity;
    }

    const [pitch, yaw] = limitGunAim(targetPitch, lastYaw);

    previousLimits.current = {
      gun,
      turret,
      depressionBonus,
      elevationBonus,
    };

    modelTransformEvent.dispatch({ pitch, yaw });
  }, [gunModule, turretModule, depressionBonus, elevationBonus]);

  useEffect(() => {
    if (tab !== TankopediaSandboxTab.DynamicArmor) {
      Tankopedia.mutate((draft) => {
        draft.shot = undefined;
      });
    }

    Tankopedia.mutate((draft) => {
      draft.highlightArmor = undefined;
    });
  }, [tab]);

  return (
    <div className={styles.wrapper} ref={wrapper}>
      <div className={styles.cavity} ref={cavity}>
        <SmartCanvas
          ref={canvas}
          resize={{ debounce: 0 }}
          gl={{
            clippingPlanes: [],
            localClippingEnabled: true,
            preserveDrawingBuffer: true,
          }}
          shadows="soft"
          onPointerDown={handlePointerDown}
          onPointerMissed={() => {
            Tankopedia.mutate((draft) => {
              draft.shot = undefined;
              draft.highlightArmor = undefined;
            });
          }}
        >
          {mounted && (
            <Content
              id={id}
              thicknessRange={thicknessRange}
              thicknessCoefficient={thicknessCoefficient}
              hasModules={hasModules}
            />
          )}
          {mounted && rendererDebug && (
            <TankopediaRendererDebug parent={cavity} />
          )}
        </SmartCanvas>

        <TankSandboxLoader />
        <TankopediaSkinSwitcher />
        <TankopediaQuickInputs />
        <Thicknesses thicknessRange={thicknessRange} />
        {hasModules && <TankopediaModulesLegend />}
        <TankopediaAntagonistControl penetration={antagonistPenetration} />
        <TankopediaOptions canvas={canvas} name={protagonistTank.slug} />

        <div className={styles["corner-actions"]} data-visible={showControls}>
          <TankopediaFullscreen target={wrapper} />
        </div>
      </div>
    </div>
  );
}

interface ContentProps {
  id: number;
  thicknessRange: ThicknessRange;
  thicknessCoefficient: number;
  hasModules: boolean;
}

function Content({
  id,
  thicknessRange,
  thicknessCoefficient,
  hasModules,
}: ContentProps) {
  const tab = Tankopedia.use((state) => state.loaders.tab.loaded);

  // this causes a re-render of the ENTIRE thing, maybe move this elsewhere?
  const revealed = Tankopedia.use((state) => state.revealed);
  const hideTankModelUnderArmor = TankopediaPersistent.use(
    (state) => state.hideTankModelUnderArmor,
  );

  return (
    <>
      <Lighting hidden={!revealed} />

      <SceneProps />

      {tab !== TankopediaSandboxTab.Modules &&
        !(
          tab === TankopediaSandboxTab.DynamicArmor && hideTankModelUnderArmor
        ) && <TankModel />}

      {tab === TankopediaSandboxTab.DynamicArmor && <TankDynamicArmor />}

      {tab === TankopediaSandboxTab.StaticArmor && (
        <TankStaticArmor
          thicknessRange={thicknessRange}
          thicknessCoefficient={thicknessCoefficient}
          hasModules={hasModules}
        />
      )}

      {tab === TankopediaSandboxTab.Modules && hasModules && (
        <TankArmorScene
          tab={tab}
          thicknessRange={thicknessRange}
          thicknessCoefficient={thicknessCoefficient}
          hasModules={hasModules}
        />
      )}

      {tab === TankopediaSandboxTab.Modules && !hasModules && (
        <TankopediaModulesSign id={id} />
      )}

      <ShotCard />
      <ArmorPlateDisplay />
      <CanvasAutoClear />

      <Suspense>
        {/* Controls within Suspense to allow for frame-perfect start of camera auto-rotate */}
        <CanvasControl />
      </Suspense>

      <InitialCameraAligner />
    </>
  );
}
