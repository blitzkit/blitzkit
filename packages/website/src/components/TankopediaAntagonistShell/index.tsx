import { alias } from "@blitzkit/core";
import { type Strings } from "@blitzkit/i18n";
import { literals } from "@blitzkit/i18n/src/literals";
import { ShellType } from "@blitzkit/protos";
import { CaretSortIcon, DotFilledIcon } from "@radix-ui/react-icons";
import { round, throttle } from "lodash-es";
import { useCallback, useMemo } from "react";
import { useDuelModules } from "../../hooks/useDuelModules";
import { useStrings } from "../../hooks/useStrings";
import { Tankopedia } from "../../stores/tankopedia";
import { resolveAugmentedShell } from "../../tankopedia/resolveAugmentedShell";
import { DuelSide } from "../../types/duelSide";
import { LazyImage } from "../LazyImage";
import { NumberField } from "../NumberField";
import { Select } from "../Select";
import { Slider } from "../Slider";
import { Text } from "../Text";
import styles from "./index.module.css";

const SHELL_LABELS = new Map<ShellType, keyof Strings["common"]["shells"]>([
  [ShellType.SHELL_TYPE_AP, "ap"],
  [ShellType.SHELL_TYPE_APCR, "ap_cr"],
  [ShellType.SHELL_TYPE_HEAT, "hc"],
  [ShellType.SHELL_TYPE_HE, "he"],
]);

interface ValueProps {
  editable: boolean;
  value: number;
  // With a `{value}` in it, like those in `strings.common.units`
  unit: string;
  onValueChange: (value: number) => void;
}

function NumberValue({ editable, value, unit, onValueChange }: ValueProps) {
  const rounded = round(value);

  if (!editable) {
    return (
      <Text className={styles.value} lowContrast>
        {literals(unit, { value: rounded })}
      </Text>
    );
  }

  return (
    <NumberField
      className={styles.value}
      variant="ghost"
      align="right"
      autoWidth
      childrenAsSuffix
      value={rounded}
      onValueChange={onValueChange}
    >
      <Text lowContrast>{literals(unit, { value: "" })}</Text>
    </NumberField>
  );
}

function AngleValue({ editable, value, unit, onValueChange }: ValueProps) {
  const text = literals(unit, { value: value.toFixed(0) });

  if (!editable) {
    return (
      <Text className={styles.value} lowContrast>
        {text}
      </Text>
    );
  }

  return (
    <>
      <Text lowContrast>{text}</Text>

      <Slider.Root
        min={0}
        max={90}
        step={1}
        defaultValue={[value]}
        onValueChange={([value]) => onValueChange(value)}
      >
        <Slider.Track>
          <Slider.Range />
        </Slider.Track>
        <Slider.Thumb />
      </Slider.Root>
    </>
  );
}

// What the antagonist fires. Only a custom shell can be edited
export function TankopediaAntagonistShell() {
  const strings = useStrings();
  const customShell = Tankopedia.use((state) => state.customShell);
  const antagonist = Tankopedia.use(
    (state) => state.members[DuelSide.Antagonist],
  );
  const protagonist = useDuelModules(DuelSide.Protagonist);

  const augmentedShell = useMemo(
    () => resolveAugmentedShell(antagonist),
    [antagonist],
  );
  const shell = customShell ?? augmentedShell;
  const editable = customShell !== undefined;

  const handleTypeChange = useCallback(
    (value: string) => {
      const type = Number(value) as ShellType;
      const modified = { ...shell, type };

      switch (type) {
        case ShellType.SHELL_TYPE_AP: {
          modified.normalization = 5;
          modified.ricochet = 70;
          modified.explosion_radius = undefined;
          break;
        }

        case ShellType.SHELL_TYPE_APCR: {
          modified.normalization = 2;
          modified.ricochet = 70;
          modified.explosion_radius = undefined;
          break;
        }

        case ShellType.SHELL_TYPE_HEAT: {
          modified.normalization = undefined;
          modified.ricochet = undefined;
          modified.explosion_radius = undefined;
          break;
        }

        case ShellType.SHELL_TYPE_HE: {
          modified.normalization = undefined;
          modified.ricochet = undefined;
          modified.explosion_radius =
            protagonist.gun.shells.find(
              (shell) => shell.type === ShellType.SHELL_TYPE_HE,
            )?.explosion_radius ?? 1;
          break;
        }
      }

      Tankopedia.mutate((draft) => {
        draft.customShell = modified;
      });
    },
    [shell, protagonist.gun],
  );

  const handleCaliberChange = useCallback((value: number) => {
    Tankopedia.mutate((draft) => {
      draft.customShell!.caliber = value;
    });
  }, []);

  const handlePenetrationChange = useCallback((value: number) => {
    Tankopedia.mutate((draft) => {
      draft.customShell!.penetration!.near = value;
    });
  }, []);

  const handleNormalizationChange = useCallback((value: number) => {
    Tankopedia.mutate((draft) => {
      draft.customShell!.normalization = value;
    });
  }, []);

  const handleRicochetChange = useMemo(
    () =>
      throttle((value: number) => {
        Tankopedia.mutate((draft) => {
          // Another shell may have been selected since the slider moved
          if (draft.customShell === undefined) return;

          draft.customShell.ricochet = value;
        });
      }, 1000),
    [],
  );

  const handleExplosionRadiusChange = useCallback((value: number) => {
    Tankopedia.mutate((draft) => {
      draft.customShell!.explosion_radius = value;
    });
  }, []);

  return (
    <div className={styles.form}>
      <Text>{strings.tanks.custom_shell.type}</Text>
      {editable ? (
        <Select.Root value={`${shell.type}`} onValueChange={handleTypeChange}>
          <Select.Trigger className={styles.value}>
            <Select.Value />

            <Select.Icon>
              <CaretSortIcon />
            </Select.Icon>
          </Select.Trigger>

          <Select.Portal>
            <Select.Content>
              <Select.Viewport>
                {[...SHELL_LABELS].map(([type, label]) => (
                  <Select.Item key={type} value={`${type}`}>
                    <Select.ItemIndicator>
                      <DotFilledIcon />
                    </Select.ItemIndicator>

                    <Select.ItemText>
                      {strings.common.shells[label]}

                      <LazyImage
                        alt={strings.common.shells[label]}
                        src={alias("api", `icons/shells/${label}.webp`)}
                      />
                    </Select.ItemText>
                  </Select.Item>
                ))}
              </Select.Viewport>
            </Select.Content>
          </Select.Portal>
        </Select.Root>
      ) : (
        <Text className={styles.value} lowContrast>
          {strings.common.shells[SHELL_LABELS.get(shell.type)!]}
        </Text>
      )}

      <Text>{strings.tanks.custom_shell.caliber}</Text>
      <NumberValue
        editable={editable}
        value={shell.caliber}
        unit={strings.common.units.mm}
        onValueChange={handleCaliberChange}
      />

      <Text>{strings.tanks.custom_shell.penetration}</Text>
      <NumberValue
        editable={editable}
        value={shell.penetration!.near}
        unit={strings.common.units.mm}
        onValueChange={handlePenetrationChange}
      />

      {(shell.type === ShellType.SHELL_TYPE_AP ||
        shell.type === ShellType.SHELL_TYPE_APCR) && (
        <>
          <Text>{strings.tanks.custom_shell.normalization}</Text>
          <AngleValue
            editable={editable}
            value={shell.normalization ?? 0}
            unit={strings.common.units.deg}
            onValueChange={handleNormalizationChange}
          />

          <Text>{strings.tanks.custom_shell.ricochet}</Text>
          <AngleValue
            editable={editable}
            value={shell.ricochet ?? 90}
            unit={strings.common.units.deg}
            onValueChange={handleRicochetChange}
          />
        </>
      )}

      {shell.type === ShellType.SHELL_TYPE_HE && (
        <>
          <Text>{strings.tanks.custom_shell.explosion_radius}</Text>
          <NumberValue
            editable={editable}
            value={shell.explosion_radius ?? 0}
            unit={strings.common.units.m}
            onValueChange={handleExplosionRadiusChange}
          />
        </>
      )}
    </div>
  );
}
