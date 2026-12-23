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
import { useMounted } from "../../hooks/useMounted";
import { usePitchLimits } from "../../hooks/usePitchLimits";
import { Tankopedia } from "../../stores/tankopedia";
import { TankopediaPersistent } from "../../stores/tankopediaPersistent";
import { TankopediaDisplay } from "../../stores/tankopediaPersistent/constants";
import { limitGunAim } from "../../tankopedia/limitGunAim";
import { DuelSide } from "../../types/duelSide";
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
import { TankopediaFullscreen } from "../TankopediaFullscreen";
import { TankopediaOptions } from "../TankopediaOptions";
import { TankopediaQuickInputs } from "../TankopediaQuickInputs";
import { TankopediaSkinSwitcher } from "../TankopediaSkinSwitcher";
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

  const protagonist = useDuelModules(DuelSide.Protagonist);

  const { turret } = useDuelModels(DuelSide.Protagonist);
  const pitchLimits = usePitchLimits(DuelSide.Protagonist);
  const display = Tankopedia.use((state) => state.loaders.display.loaded);

  const protagonistCharacteristics = useCharacteristics(DuelSide.Protagonist);
  const antagonistCharacteristics = useCharacteristics(DuelSide.Antagonist);

  const depressionBonus = protagonistCharacteristics.get(
    "_pitch_limit_down_bonus",
  ) as number;
  const elevationBonus = protagonistCharacteristics.get(
    "_pitch_limit_up_bonus",
  ) as number;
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
    pitchLimits,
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
      previous.pitchLimits,
      previous.turret.yaw,
      previous.depressionBonus,
      previous.elevationBonus,
    );
    const [previousHighest] = applyPitchYawLimits(
      Infinity,
      lastYaw,
      previous.pitchLimits,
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
      pitchLimits,
      turret,
      depressionBonus,
      elevationBonus,
    };

    modelTransformEvent.dispatch({ pitch, yaw });
  }, [pitchLimits, protagonist.turret, depressionBonus, elevationBonus]);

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
        <TankopediaSkinSwitcher />
        <TankopediaQuickInputs />
        <Thicknesses thicknessRange={thicknessRange} />
        <TankopediaAntagonistControl penetration={antagonistPenetration} />
        <TankopediaOptions canvas={canvas} name={protagonistTank.slug} />

        <div className={styles["corner-actions"]} data-visible={showControls}>
          <TankopediaFullscreen target={wrapper} />
        </div>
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
