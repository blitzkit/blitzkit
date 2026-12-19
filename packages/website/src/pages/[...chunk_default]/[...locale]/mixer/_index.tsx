import type {
  GunDefinition,
  TankDefinition,
  TurretDefinition,
} from "@blitzkit/protos";
import { UpdateIcon } from "@radix-ui/react-icons";
import { useRef } from "react";
import { Button } from "../../../../components/Button";
import { MixerModuleChooser } from "../../../../components/MixerModuleChooser";
import { MixerModuleSeparator } from "../../../../components/MixerModuleSeparator";
import { MixerScene } from "../../../../components/MixerScene";
import { ScreenshotButton } from "../../../../components/ScreenshotButton";
import { curateMixer } from "../../../../core/blitzkit/curateMixer";
import { withErrorWrapper } from "../../../../hocs/withErrorWrapper";
import { withLocale } from "../../../../hocs/withLocale";
import { useStrings } from "../../../../hooks/useStrings";
import { Mixer, type MixerGun } from "../../../../stores/mixer";
import { Tankopedia } from "../../../../stores/tankopedia";
import type { MaybeSkeletonComponentProps } from "../../../../types/maybeSkeletonComponentProps";
import styles from "./_index.module.css";

function mixerGun(
  tank: TankDefinition,
  turret?: TurretDefinition,
  gun?: GunDefinition,
) {
  return {
    tank,
    turret: turret ?? tank.turrets.at(-1)!,
    gun: gun ?? turret?.guns.at(-1) ?? tank.turrets.at(-1)!.guns.at(-1)!,
  } satisfies MixerGun;
}

export const Page = withLocale(
  withErrorWrapper(({ skeleton }: MaybeSkeletonComponentProps) => {
    const initial = useRef(curateMixer());

    Mixer.useInitialization(() => initial.current, import.meta.env.SSR);
    Tankopedia.useInitialization(
      () => initial.current.hull,
      import.meta.env.SSR,
    );

    return (
      <div className={styles.wrapper}>
        <Content skeleton={skeleton} />
      </div>
    );
  })
);

function Content({ skeleton }: MaybeSkeletonComponentProps) {
  const hullTankId = Mixer.use((state) => state.hull);
  const turretTankId = Mixer.use((state) => state.turret.tank.id);
  const turretTurretId = Mixer.use((state) => state.turret.turret.id);
  const gunTankId = Mixer.use((state) => state.gun.tank.id);
  const gunTurretId = Mixer.use((state) => state.gun.turret.id);
  const gunGunId = Mixer.use((state) => state.gun.gun.id);
  const maskTankId = Mixer.use((state) => state.mask.tank.id);
  const maskTurretId = Mixer.use((state) => state.mask.turret.id);
  const maskGunId = Mixer.use((state) => state.mask.gun.id);
  const canvas = useRef<HTMLCanvasElement>(null!);
  const strings = useStrings();

  return (
    <div className={styles.content}>
      <div className={styles.scene}>
        {!skeleton && <MixerScene ref={canvas} />}
      </div>

      <div className={styles.controls}>
        <div className={styles.row}>
          <ScreenshotButton
            name={hullTankId.slug}
            canvas={canvas}
            variant="surface"
          >
            {strings.mixer.screenshot}
          </ScreenshotButton>

          <Button
            variant="surface"
            onClick={() => {
              const mixed = curateMixer();

              Mixer.mutate((draft) => {
                Object.assign(draft, mixed);
              });
            }}
          >
            <UpdateIcon />
            {strings.mixer.randomize}
          </Button>
        </div>

        <div className={styles.modules}>
          <MixerModuleChooser
            skeleton={skeleton}
            tank={hullTankId.id}
            onSelect={(tank) => {
              Mixer.mutate((draft) => {
                draft.hull = tank;
              });
            }}
          />
          <MixerModuleSeparator />
          <MixerModuleChooser
            skeleton={skeleton}
            tank={turretTankId}
            turret={turretTurretId}
            onSelect={(tank, turret) => {
              Mixer.mutate((draft) => {
                draft.turret = {
                  tank,
                  turret: turret ?? tank.turrets.at(-1)!,
                };
              });
            }}
          />
          <MixerModuleSeparator />
          <MixerModuleChooser
            skeleton={skeleton}
            tank={gunTankId}
            turret={gunTurretId}
            gun={gunGunId}
            onSelect={(tank, turret, gun) => {
              Mixer.mutate((draft) => {
                draft.gun = mixerGun(tank, turret, gun);
              });
            }}
          />
          <MixerModuleSeparator />
          <MixerModuleChooser
            skeleton={skeleton}
            tank={maskTankId}
            turret={maskTurretId}
            gun={maskGunId}
            onSelect={(tank, turret, gun) => {
              Mixer.mutate((draft) => {
                draft.mask = mixerGun(tank, turret, gun);
              });
            }}
          />
        </div>
      </div>
    </div>
  );
}
