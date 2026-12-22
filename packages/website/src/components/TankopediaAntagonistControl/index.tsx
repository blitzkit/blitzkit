import { alias, romanize } from "@blitzkit/core";
import { literals } from "@blitzkit/i18n";
import type { TankDefinition, Unlock } from "@blitzkit/protos";
import { useCallback } from "react";
import { useAbsoluteDisplay } from "../../hooks/useAbsoluteDisplay";
import { useDuelModules } from "../../hooks/useDuelModules";
import { useLoadoutDuel } from "../../hooks/useLoadoutDuel";
import { useEquipment } from "../../hooks/useEquipment";
import { useStrings } from "../../hooks/useStrings";
import { useUnwrapper } from "../../hooks/useUnwrapper";
import { Tankopedia } from "../../stores/tankopedia";
import { TankopediaDisplay } from "../../stores/tankopediaPersistent/constants";
import { createTankState } from "../../tankopedia/createTankState";
import {
  ModuleExtreme,
  selectAllModules,
} from "../../tankopedia/selectAllModules";
import { selectModule } from "../../tankopedia/selectModule";
import { PanelVariant } from "../../ui/panelVariant";
import { CustomShellButton } from "../CustomShellButton";
import { Discriminator } from "../Discriminator";
import { EqualIcon } from "../EqualIcon";
import { IconButton } from "../IconButton";
import { LazyImage } from "../LazyImage";
import { LoadoutModules } from "../LoadoutModules";
import { Popover } from "../Popover";
import { TankopediaDynamicArmorButton } from "../TankopediaDynamicArmorButton";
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
  const isDynamicArmorDisplay = useAbsoluteDisplay(
    TankopediaDisplay.DynamicArmor,
  );
  const hasCustomShell = Tankopedia.use(
    (state) => state.customShell !== undefined,
  );
  const equalize = Tankopedia.use((state) => state.environment.equalize);

  const hasCalibratedShells = useEquipment("antagonist", 103);
  const hasEnhancedArmor = useEquipment("protagonist", 110);

  const antagonistState = Tankopedia.use((state) => state.antagonist);
  const antagonist = useDuelModules("antagonist");
  const duel = useLoadoutDuel("antagonist");

  const tankName = unwrap(antagonist.tank.name);
  const gunName = unwrap(antagonist.gun.name!);
  const shellName = hasCustomShell
    ? strings.tanks.custom_shell.title
    : unwrap(antagonist.shell.name!);
  const shellIcon = hasCustomShell
    ? "/assets/images/icons/custom-shell.png"
    : alias("api", `icons/shells/${antagonist.shell.icon}.webp`);

  const isVisible = showControls && isDynamicArmorDisplay;

  const handleTankSelect = useCallback((tank: TankDefinition) => {
    Tankopedia.mutate((draft) => {
      draft.antagonist = createTankState(tank);
      draft.shot = undefined;
      draft.customShell = undefined;
    });
  }, []);

  const handleModuleSelect = useCallback(
    (unlock: Unlock) => {
      Tankopedia.mutate((draft) => {
        selectModule(draft.antagonist, antagonist.tank, unlock);
        draft.shot = undefined;
        draft.customShell = undefined;
      });
    },
    [antagonist.tank],
  );

  const selectAll = useCallback(
    (extreme: ModuleExtreme) => {
      Tankopedia.mutate((draft) => {
        selectAllModules(draft.antagonist, antagonist.tank, extreme);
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
    <div className={styles["antagonist-control"]} data-visible={isVisible}>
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
            <Popover.Content side="left" align="center">
              <LoadoutModules
                tank={antagonist.tank}
                duel={duel}
                selected={antagonistState}
                onSelect={handleModuleSelect}
                onStock={handleStock}
                onMaximize={handleMaximize}
                hideTanks
              />
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>

        <Popover.Root>
          <Tooltip tooltip={shellName} side="left">
            <Popover.Trigger asChild>
              <IconButton
                parentListChild="vertical"
                variant="soft"
                color="gray"
                size="major"
              >
                <LazyImage alt={shellName} src={shellIcon} />
              </IconButton>
            </Popover.Trigger>
          </Tooltip>

          <Popover.Portal>
            <Popover.Content
              side="left"
              align="center"
              variant={PanelVariant.Bare}
            >
              <div className={styles["shell-menu"]}>
                {antagonist.gun.shells.map((thisShell) => {
                  const selected =
                    thisShell.id === antagonist.shell.id && !hasCustomShell;
                  const name = unwrap(thisShell.name!);

                  return (
                    <Tooltip key={thisShell.id} tooltip={name} side="top">
                      <IconButton
                        parentListChild="horizontal"
                        color={selected ? undefined : "gray"}
                        variant={selected ? "solid" : "soft"}
                        highContrast={selected}
                        size="major"
                        onClick={() => {
                          Tankopedia.mutate((draft) => {
                            draft.antagonist.shell = thisShell.id;
                            draft.shot = undefined;
                            draft.customShell = undefined;
                          });
                        }}
                      >
                        <LazyImage
                          alt={name}
                          src={alias(
                            "api",
                            `icons/shells/${thisShell.icon}.webp`,
                          )}
                        />
                      </IconButton>
                    </Tooltip>
                  );
                })}

                <CustomShellButton parentListChild="horizontal" />
              </div>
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
                  delete draft.antagonist.equipment[0];
                } else {
                  draft.antagonist.equipment[0] = 1;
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
                  delete draft.protagonist.equipment[4];
                } else {
                  draft.protagonist.equipment[4] = 0;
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

        <TankopediaDynamicArmorButton parentListChild="vertical" />
      </div>

      <Tooltip tooltip={strings.tanks.antagonist_control.equalize} side="left">
        <IconButton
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
    </div>
  );
}
