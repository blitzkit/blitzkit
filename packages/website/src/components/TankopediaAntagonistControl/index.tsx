import { alias, romanize } from "@blitzkit/core";
import { literals } from "@blitzkit/i18n";
import type { TankDefinition, Unlock } from "@blitzkit/protos";
import { useCallback } from "react";
import {
  DYNAMIC_ARMOR_ID,
  TUNGSTEN_ROUNDS_ID,
} from "../../config/duelConsumables";
import { useAbsoluteSandboxTab } from "../../hooks/useAbsoluteSandboxTab";
import { useDuelModules } from "../../hooks/useDuelModules";
import { useEquipment } from "../../hooks/useEquipment";
import { useStrings } from "../../hooks/useStrings";
import { useUnwrapper } from "../../hooks/useUnwrapper";
import { Tankopedia } from "../../stores/tankopedia";
import { TankopediaSandboxTab } from "../../stores/tankopediaPersistent/constants";
import { createTankState } from "../../tankopedia/createTankState";
import { hasModuleUpgrades } from "../../tankopedia/hasModuleUpgrades";
import {
  ModuleExtreme,
  selectAllModules,
} from "../../tankopedia/selectAllModules";
import { selectModule } from "../../tankopedia/selectModule";
import { DuelSide } from "../../types/duelSide";
import { CustomShellButton } from "../CustomShellButton";
import { Discriminator } from "../Discriminator";
import { EqualIcon } from "../EqualIcon";
import { IconButton } from "../IconButton";
import { LazyImage } from "../LazyImage";
import { LoadoutModules } from "../LoadoutModules";
import { LoadoutSection } from "../LoadoutSection";
import { Popover } from "../Popover";
import { SandboxEdge, SandboxEdgeSide } from "../SandboxEdge";
import { ShellSelector } from "../ShellSelector";
import { TankopediaAntagonistShell } from "../TankopediaAntagonistShell";
import { TankopediaConsumableButton } from "../TankopediaConsumableButton";
import { TankSearchDialog } from "../TankSearchDialog";
import { Text } from "../Text";
import { Tooltip } from "../Tooltip";
import styles from "./index.module.css";

interface TankopediaAntagonistControlProps {
  penetration: number;
}

export function TankopediaAntagonistControl({
  penetration,
}: TankopediaAntagonistControlProps) {
  const strings = useStrings();
  const unwrap = useUnwrapper();

  const showControls = Tankopedia.use((state) => state.showControls);
  const isDynamicArmorTab = useAbsoluteSandboxTab(
    TankopediaSandboxTab.DynamicArmor,
  );
  const hasCustomShell = Tankopedia.use(
    (state) => state.customShell !== undefined,
  );
  const equalize = Tankopedia.use((state) => state.environment.equalize);

  const hasCalibratedShells = useEquipment(DuelSide.Antagonist, 103);
  const hasEnhancedArmor = useEquipment(DuelSide.Protagonist, 110);

  const antagonist = useDuelModules(DuelSide.Antagonist);

  const tankName = unwrap(antagonist.tank.name);
  const gunName = unwrap(antagonist.gun.name!);
  const shellName = hasCustomShell
    ? strings.tanks.custom_shell.title
    : unwrap(antagonist.shell.name!);
  const shellIcon = hasCustomShell
    ? "/assets/images/icons/custom-shell.png"
    : alias("api", `icons/shells/${antagonist.shell.icon}.webp`);

  const isVisible = showControls && isDynamicArmorTab;

  const handleTankSelect = useCallback((tank: TankDefinition) => {
    Tankopedia.mutate((draft) => {
      draft.members[DuelSide.Antagonist] = createTankState(tank);
      draft.shot = undefined;
      draft.customShell = undefined;
    });
  }, []);

  const handleShellSelect = useCallback((id: number) => {
    Tankopedia.mutate((draft) => {
      draft.members[DuelSide.Antagonist].shell = id;
      draft.shot = undefined;
      draft.customShell = undefined;
    });
  }, []);

  const handleModuleSelect = useCallback(
    (unlock: Unlock) => {
      Tankopedia.mutate((draft) => {
        selectModule(
          draft.members[DuelSide.Antagonist],
          antagonist.tank,
          unlock,
        );
        draft.shot = undefined;
        draft.customShell = undefined;
      });
    },
    [antagonist.tank],
  );

  const selectAll = useCallback(
    (extreme: ModuleExtreme) => {
      Tankopedia.mutate((draft) => {
        selectAllModules(
          draft.members[DuelSide.Antagonist],
          antagonist.tank,
          extreme,
        );
        draft.shot = undefined;
        draft.customShell = undefined;
      });
    },
    [antagonist.tank],
  );

  const handleStock = useCallback(
    () => selectAll(ModuleExtreme.Stock),
    [selectAll],
  );

  const handleMaximize = useCallback(
    () => selectAll(ModuleExtreme.Top),
    [selectAll],
  );

  return (
    <SandboxEdge
      className={styles["antagonist-control"]}
      side={SandboxEdgeSide.Right}
      visible={isVisible}
    >
      <Text lowContrast>
        {literals(strings.common.units.mm, {
          value: penetration.toFixed(0),
        })}
      </Text>

      <div className={styles.group}>
        <Tooltip tooltip={tankName} side="left">
          <TankSearchDialog onSelect={handleTankSelect}>
            <IconButton
              parentListChild="vertical"
              variant="soft"
              color="gray"
              size="major"
            >
              <LazyImage
                className={styles["tank-image"]}
                alt={tankName}
                src={alias("api", `tanks/${antagonist.tank.id}/icons/big.webp`)}
              />

              <Discriminator>{romanize(antagonist.tank.tier)}</Discriminator>
            </IconButton>
          </TankSearchDialog>
        </Tooltip>

        {hasModuleUpgrades(antagonist.tank) && (
          <Popover.Root>
            <Tooltip tooltip={gunName} side="left">
              <Popover.Trigger asChild>
                <IconButton
                  parentListChild="vertical"
                  variant="soft"
                  color="gray"
                  size="major"
                >
                  <LazyImage
                    alt={gunName}
                    src={alias("api", "icons/modules/gun.webp")}
                  />

                  <Discriminator>{romanize(antagonist.gun.tier)}</Discriminator>
                </IconButton>
              </Popover.Trigger>
            </Tooltip>

            <Popover.Portal>
              <Popover.Content side="left">
                <LoadoutModules
                  mounted={antagonist}
                  onSelect={handleModuleSelect}
                  onStock={handleStock}
                  onMaximize={handleMaximize}
                  hideTanks
                />
              </Popover.Content>
            </Popover.Portal>
          </Popover.Root>
        )}

        <Popover.Root>
          <Popover.Trigger asChild>
            <IconButton
              listChild="vertical"
              variant="soft"
              color="gray"
              size="major"
            >
              <LazyImage alt={shellName} src={shellIcon} />
            </IconButton>
          </Popover.Trigger>

          <Popover.Portal>
            <Popover.Content side="left">
              <LoadoutSection title={strings.tanks.loadout.shells}>
                <TankopediaAntagonistShell />

                <ShellSelector
                  className={styles.shells}
                  gun={antagonist.gun}
                  selected={hasCustomShell ? null : antagonist.shell.id}
                  onSelect={handleShellSelect}
                >
                  <CustomShellButton />
                </ShellSelector>
              </LoadoutSection>
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      </div>

      <div className={styles.group}>
        <Tooltip
          tooltip={strings.tanks.antagonist_control.calibrated_shells}
          side="left"
        >
          <IconButton
            parentListChild="vertical"
            color={hasCalibratedShells ? undefined : "gray"}
            variant={hasCalibratedShells ? "solid" : "soft"}
            highContrast={hasCalibratedShells}
            size="major"
            onClick={() => {
              Tankopedia.mutate((draft) => {
                draft.shot = undefined;

                if (hasCalibratedShells) {
                  delete draft.members[DuelSide.Antagonist].equipment[0];
                } else {
                  draft.members[DuelSide.Antagonist].equipment[0] = 1;
                }
              });
            }}
          >
            <LazyImage
              alt={strings.tanks.antagonist_control.calibrated_shells}
              src={alias("api", "icons/equipment/103.webp")}
            />
          </IconButton>
        </Tooltip>

        <Tooltip
          tooltip={strings.tanks.antagonist_control.enhanced_armor}
          side="left"
        >
          <IconButton
            parentListChild="vertical"
            color={hasEnhancedArmor ? undefined : "gray"}
            variant={hasEnhancedArmor ? "solid" : "soft"}
            highContrast={hasEnhancedArmor}
            size="major"
            onClick={() => {
              Tankopedia.mutate((draft) => {
                draft.shot = undefined;

                if (hasEnhancedArmor) {
                  delete draft.members[DuelSide.Protagonist].equipment[4];
                } else {
                  draft.members[DuelSide.Protagonist].equipment[4] = 0;
                }
              });
            }}
          >
            <LazyImage
              alt={strings.tanks.antagonist_control.enhanced_armor}
              src={alias("api", "icons/equipment/110.webp")}
            />
          </IconButton>
        </Tooltip>

        <TankopediaConsumableButton
          side={DuelSide.Protagonist}
          id={DYNAMIC_ARMOR_ID}
          parentListChild="vertical"
        />

        <TankopediaConsumableButton
          side={DuelSide.Antagonist}
          id={TUNGSTEN_ROUNDS_ID}
          parentListChild="vertical"
        />
      </div>

      <Tooltip tooltip={strings.tanks.antagonist_control.equalize} side="left">
        <IconButton
          className={styles.equalize}
          color={equalize ? undefined : "gray"}
          variant={equalize ? "solid" : "soft"}
          highContrast={equalize}
          size="major"
          onClick={() => {
            Tankopedia.mutate((draft) => {
              draft.environment.equalize = !draft.environment.equalize;
              draft.shot = undefined;
            });
          }}
        >
          <EqualIcon />
        </IconButton>
      </Tooltip>
    </SandboxEdge>
  );
}
