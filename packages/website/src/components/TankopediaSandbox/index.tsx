import { Suspense, useEffect, useMemo, useRef } from "react";
import { api } from "../../api/dynamic";
import { DEFAULT_EQUALIZER } from "../../config/equalizer";
import { applyPitchYawLimits } from "../../core/blitz/applyPitchYawLimits";
import { modelTransformEvent } from "../../core/blitzkit/modelTransform";
import { Pose, poseEvent } from "../../core/blitzkit/pose";
import { withErrorWrapper } from "../../hocs/withErrorWrapper";
import { withLocale } from "../../hocs/withLocale";
import { useCharacteristics } from "../../hooks/useCharacteristics";
import { useDuelModels } from "../../hooks/useDuelModels";
import { useDuelModules } from "../../hooks/useDuelModules";
import { useEquipment } from "../../hooks/useEquipment";
import { useMounted } from "../../hooks/useMounted";
import { Tankopedia } from "../../stores/tankopedia";
import { TankopediaPersistent } from "../../stores/tankopediaPersistent";
import { TankopediaDisplay } from "../../stores/tankopediaPersistent/constants";
import { ArmorPlateDisplay } from "../ArmorPlateDisplay";
import { CanvasAutoClear } from "../CanvasAutoClear";
import { CanvasControl } from "../CanvasControl";
import { InitialCameraAligner } from "../InitialCameraAligner";
import { Lighting } from "../Lighting";
import { SceneProps } from "../SceneProps";
import { ShotCard } from "../ShotCard";
import { SmartCanvas } from "../SmartCanvas";
import { TankDynamicArmor } from "../TankDynamicArmor";
import { TankModel } from "../TankModel";
import { TankopediaAntagonistControl } from "../TankopediaAntagonistControl";
import { TankopediaCamouflageDrawer } from "../TankopediaCamouflageDrawer";
import { TankopediaFullscreen } from "../TankopediaFullscreen";
import { TankopediaOptions } from "../TankopediaOptions";
import { TankopediaQuickInputs } from "../TankopediaQuickInputs";
import { TankopediaSkinAnimationButton } from "../TankopediaSkinAnimationButton";
import { TankSandboxLoader } from "../TankSandboxLoader";
import { TankStaticArmor, type ThicknessRange } from "../TankStaticArmor";
import { Thicknesses } from "../Thicknesses";
import styles from "./index.module.css";

const tanks = await api.tanks();

interface TankopediaSandboxProps {
  id: number;
}

export const TankopediaSandbox = withErrorWrapper(
  withLocale<TankopediaSandboxProps>(Sandbox),
);

function Sandbox({ id }: TankopediaSandboxProps) {
  const protagonistTank = tanks.tanks[id];

  Tankopedia.useInitialization(() => protagonistTank, import.meta.env.SSR);

  const equalize = Tankopedia.use((state) => state.environment.equalize);
  const showControls = Tankopedia.use((state) => state.showControls);
  const mounted = useMounted();
  const wrapper = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null!);
  const hasImprovedVerticalStabilizer = useEquipment("protagonist", 122);
  const hasDownImprovedVerticalStabilizer = useEquipment("protagonist", 124);

  const protagonist = useDuelModules("protagonist");

  const { turret, gun } = useDuelModels("protagonist");
  const display = Tankopedia.use((state) => state.loaders.display.loaded);

  const antagonistCharacteristics = useCharacteristics("antagonist");
  const antagonistPenetration = antagonistCharacteristics.get(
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
          const [pitch, yaw] = applyPitchYawLimits(
            -Infinity,
            0,
            gun.pitch!,
            turret.yaw,
            hasImprovedVerticalStabilizer,
            hasDownImprovedVerticalStabilizer,
          );

          modelTransformEvent.dispatch({ pitch, yaw });

          break;
        }

        case Pose.FaceHug: {
          const [pitch, yaw] = applyPitchYawLimits(
            Infinity,
            0,
            gun.pitch!,
            turret.yaw,
            hasImprovedVerticalStabilizer,
            hasDownImprovedVerticalStabilizer,
          );

          modelTransformEvent.dispatch({ pitch, yaw });

          break;
        }

        case Pose.Default: {
          const [pitch, yaw] = applyPitchYawLimits(
            0,
            0,
            gun.pitch!,
            turret.yaw,
            hasImprovedVerticalStabilizer,
            hasDownImprovedVerticalStabilizer,
          );

          modelTransformEvent.dispatch({ pitch, yaw });

          break;
        }
      }
    }

    poseEvent.on(handlePoseEvent);

    return () => {
      poseEvent.off(handlePoseEvent);
    };
  }, [
    gun,
    turret,
    hasImprovedVerticalStabilizer,
    hasDownImprovedVerticalStabilizer,
  ]);

  const previousLimits = useRef({
    gun,
    turret,
    hasImprovedVerticalStabilizer,
    hasDownImprovedVerticalStabilizer,
  });

  useEffect(() => {
    const { pitch: lastPitch, yaw: lastYaw } = modelTransformEvent.last!;
    const previous = previousLimits.current;

    const [previousLowest] = applyPitchYawLimits(
      -Infinity,
      lastYaw,
      previous.gun.pitch!,
      previous.turret.yaw,
      previous.hasImprovedVerticalStabilizer,
      previous.hasDownImprovedVerticalStabilizer,
    );
    const [previousHighest] = applyPitchYawLimits(
      Infinity,
      lastYaw,
      previous.gun.pitch!,
      previous.turret.yaw,
      previous.hasImprovedVerticalStabilizer,
      previous.hasDownImprovedVerticalStabilizer,
    );

    // a gun resting on a limit follows that limit as it moves
    let targetPitch = lastPitch;

    if (lastPitch <= previousLowest) {
      targetPitch = -Infinity;
    } else if (lastPitch >= previousHighest) {
      targetPitch = Infinity;
    }

    const [pitch, yaw] = applyPitchYawLimits(
      targetPitch,
      lastYaw,
      gun.pitch!,
      turret.yaw,
      hasImprovedVerticalStabilizer,
      hasDownImprovedVerticalStabilizer,
    );

    previousLimits.current = {
      gun,
      turret,
      hasImprovedVerticalStabilizer,
      hasDownImprovedVerticalStabilizer,
    };

    modelTransformEvent.dispatch({ pitch, yaw });
  }, [
    protagonist.gun,
    protagonist.turret,
    hasImprovedVerticalStabilizer,
    hasDownImprovedVerticalStabilizer,
  ]);

  useEffect(() => {
    if (display !== TankopediaDisplay.DynamicArmor) {
      Tankopedia.mutate((draft) => {
        draft.shot = undefined;
      });
    }

    if (display !== TankopediaDisplay.StaticArmor) {
      Tankopedia.mutate((draft) => {
        draft.highlightArmor = undefined;
      });
    }
  }, [display]);

  return (
    <div className={styles.wrapper} ref={wrapper}>
      <div className={styles.cavity}>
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
          {mounted && <Content thicknessRange={thicknessRange} />}
        </SmartCanvas>

        <TankSandboxLoader />
        <TankopediaQuickInputs />
        <Thicknesses thicknessRange={thicknessRange} />
        <TankopediaAntagonistControl penetration={antagonistPenetration} />
        <TankopediaOptions canvas={canvas} name={protagonistTank.slug} />

        <div className={styles["corner-actions"]} data-visible={showControls}>
          <TankopediaSkinAnimationButton />
          <TankopediaFullscreen target={wrapper} />
        </div>

        <TankopediaCamouflageDrawer />
      </div>
    </div>
  );
}

function Content({ thicknessRange }: { thicknessRange: ThicknessRange }) {
  const display = Tankopedia.use((state) => state.loaders.display.loaded);

  // this causes a re-render of the ENTIRE thing, maybe move this elsewhere?
  const revealed = Tankopedia.use((state) => state.revealed);
  const hideTankModelUnderArmor = TankopediaPersistent.use(
    (state) => state.hideTankModelUnderArmor,
  );

  return (
    <>
      <Lighting hidden={!revealed} />

      <SceneProps />

      {(display === TankopediaDisplay.Model ||
        (display === TankopediaDisplay.DynamicArmor &&
          !hideTankModelUnderArmor)) && <TankModel />}
      {display === TankopediaDisplay.DynamicArmor && <TankDynamicArmor />}
      {display === TankopediaDisplay.StaticArmor && (
        <TankStaticArmor thicknessRange={thicknessRange} />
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
