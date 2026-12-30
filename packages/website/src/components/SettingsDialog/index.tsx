import { CaretSortIcon, DotFilledIcon, ExitIcon } from "@radix-ui/react-icons";
import { useCallback, type ReactNode } from "react";
import { TANKOPEDIA_HIGHLIGHT_MODE_GRADIENTS } from "../../config/tankopediaHighlightModeGradients";
import type { LocaleOption } from "../../core/i18n/getLocaleOptions";
import { AuthProvider, signOut } from "../../core/blitzkit/auth";
import { withLocale } from "../../hocs/withLocale";
import { useStrings } from "../../hooks/useStrings";
import { App, ReduceMotion } from "../../stores/app";
import { MapsPersistent } from "../../stores/mapsPersistent";
import { TankopediaPersistent } from "../../stores/tankopediaPersistent";
import {
  TANKOPEDIA_HIGHLIGHT_MODES,
  TankopediaHighlightMode,
} from "../../stores/tankopediaPersistent/constants";
import { Graphics } from "../../types/graphics";
import { Button } from "../Button";
import { Dialog } from "../Dialog";
import { GraphicsSelect } from "../GraphicsSelect";
import { LocaleSelect } from "../LocaleSelect";
import { Select } from "../Select";
import { Switch } from "../Switch";
import { TankopediaHighlightModeSwatch } from "../TankopediaHighlightModeSwatch";
import { Text } from "../Text";
import { classNames } from "../../ui/classNames";
import styles from "./index.module.css";

interface SettingsDialogProps {
  children: ReactNode;
  localeOptions: LocaleOption[];
}

export const SettingsDialog = withLocale(
  ({ children, localeOptions }: SettingsDialogProps) => {
    const strings = useStrings();
    const developerMode = App.useDeferred(
      (state) => state.developerMode,
      false,
    );
    const autoLoadModels = App.useDeferred(
      (state) => state.autoLoadModels,
      true,
    );
    const reduceMotion = App.useDeferred(
      (state) => state.reduceMotion,
      ReduceMotion.Device,
    );
    const tankopediaGraphics = TankopediaPersistent.useDeferred(
      (state) => state.graphics,
      Graphics.High,
    );
    const mapsGraphics = MapsPersistent.useDeferred(
      (state) => state.graphics,
      Graphics.High,
    );

    const hideTankModelUnderArmor = TankopediaPersistent.useDeferred(
      (state) => state.hideTankModelUnderArmor,
      false,
    );
    const wireframe = TankopediaPersistent.useDeferred(
      (state) => state.wireframe,
      false,
    );
    const opaque = TankopediaPersistent.useDeferred(
      (state) => state.opaque,
      false,
    );
    const highlightMode = TankopediaPersistent.useDeferred(
      (state) => state.highlightMode,
      TankopediaHighlightMode.Classic,
    );
    const invertedHighlight = TankopediaPersistent.useDeferred(
      (state) => state.invertedHighlight,
      false,
    );

    const changeHideTankModelUnderArmor = useCallback((checked: boolean) => {
      TankopediaPersistent.mutate((draft) => {
        draft.hideTankModelUnderArmor = checked;
      });
    }, []);
    const changeWireframe = useCallback((checked: boolean) => {
      TankopediaPersistent.mutate((draft) => {
        draft.wireframe = checked;
      });
    }, []);
    const changeOpaque = useCallback((checked: boolean) => {
      TankopediaPersistent.mutate((draft) => {
        draft.opaque = checked;
      });
    }, []);
    const changeHighlightMode = useCallback((value: string) => {
      TankopediaPersistent.mutate((draft) => {
        draft.highlightMode = value as TankopediaHighlightMode;
      });
    }, []);
    const changeTankopediaGraphics = useCallback((value: Graphics) => {
      TankopediaPersistent.mutate((draft) => {
        draft.graphics = value;
      });
    }, []);
    const changeMapsGraphics = useCallback((value: Graphics) => {
      MapsPersistent.mutate((draft) => {
        draft.graphics = value;
      });
    }, []);

    const signOutWargaming = useCallback(() => {
      signOut(AuthProvider.Wargaming);
    }, []);

    return (
      <Dialog.Root>
        <Dialog.Trigger className={styles.trigger}>{children}</Dialog.Trigger>

        <Dialog.Portal>
          <Dialog.Overlay>
            <Dialog.Content data-size="minor">
              <Dialog.Header>
                <Dialog.Title>{strings.navbar.settings}</Dialog.Title>
              </Dialog.Header>

              <Dialog.Body>
                <div className={styles.groups}>
                  <div className={styles.group}>
                    <div className={styles.row}>
                      <Text>{strings.settings.language}</Text>
                      <LocaleSelect options={localeOptions} />
                    </div>

                    <div className={styles.row}>
                      <Text>{strings.settings.reduce_motion.title}</Text>

                      <Select.Root
                        value={`${reduceMotion}`}
                        onValueChange={(value) => {
                          App.mutate((draft) => {
                            draft.reduceMotion = Number(value);
                          });
                        }}
                      >
                        <Select.Trigger>
                          <Select.Value />

                          <Select.Icon>
                            <CaretSortIcon />
                          </Select.Icon>
                        </Select.Trigger>

                        <Select.Portal>
                          <Select.Content>
                            <Select.Viewport>
                              <Select.Item value={`${ReduceMotion.Device}`}>
                                <Select.ItemIndicator>
                                  <DotFilledIcon />
                                </Select.ItemIndicator>

                                <Select.ItemText>
                                  {strings.settings.device_preference}
                                </Select.ItemText>
                              </Select.Item>

                              <Select.Separator />

                              <Select.Item value={`${ReduceMotion.On}`}>
                                <Select.ItemIndicator>
                                  <DotFilledIcon />
                                </Select.ItemIndicator>

                                <Select.ItemText>
                                  {strings.settings.reduce_motion.on}
                                </Select.ItemText>
                              </Select.Item>

                              <Select.Item value={`${ReduceMotion.Off}`}>
                                <Select.ItemIndicator>
                                  <DotFilledIcon />
                                </Select.ItemIndicator>

                                <Select.ItemText>
                                  {strings.settings.reduce_motion.off}
                                </Select.ItemText>
                              </Select.Item>
                            </Select.Viewport>
                          </Select.Content>
                        </Select.Portal>
                      </Select.Root>
                    </div>
                  </div>

                  <div className={styles.group}>
                    <div className={styles.row}>
                      <Text>{strings.settings.tankopedia_graphics}</Text>
                      <GraphicsSelect
                        value={tankopediaGraphics}
                        onValueChange={changeTankopediaGraphics}
                      />
                    </div>

                    <div className={styles.row}>
                      <Text>{strings.settings.maps_graphics}</Text>
                      <GraphicsSelect
                        value={mapsGraphics}
                        onValueChange={changeMapsGraphics}
                      />
                    </div>

                    <div className={styles.row}>
                      <Text>{strings.settings.auto_load_models}</Text>
                      <Switch
                        checked={autoLoadModels}
                        onCheckedChange={(checked) => {
                          App.mutate((draft) => {
                            draft.autoLoadModels = checked;
                          });
                        }}
                      />
                    </div>
                  </div>

                  <div className={styles.group}>
                    <div className={styles.row}>
                      <Text>{strings.tanks.highlight_mode.label}</Text>

                      <Select.Root
                        value={highlightMode}
                        onValueChange={changeHighlightMode}
                      >
                        <Select.Trigger>
                          <Select.Value />

                          <Select.Icon>
                            <CaretSortIcon />
                          </Select.Icon>
                        </Select.Trigger>

                        <Select.Portal>
                          <Select.Content>
                            <Select.Viewport>
                              {TANKOPEDIA_HIGHLIGHT_MODES.map((value) => (
                                <Select.Item key={value} value={value}>
                                  <Select.ItemIndicator>
                                    <DotFilledIcon />
                                  </Select.ItemIndicator>

                                  <Select.ItemText>
                                    {strings.tanks.highlight_mode[value]}
                                  </Select.ItemText>

                                  <TankopediaHighlightModeSwatch
                                    gradient={TANKOPEDIA_HIGHLIGHT_MODE_GRADIENTS.get(
                                      value,
                                    )!}
                                    inverted={invertedHighlight}
                                  />
                                </Select.Item>
                              ))}
                            </Select.Viewport>
                          </Select.Content>
                        </Select.Portal>
                      </Select.Root>
                    </div>

                    <div className={styles.row}>
                      <Text>{strings.settings.hide_tank_under_armor}</Text>
                      <Switch
                        checked={hideTankModelUnderArmor}
                        onCheckedChange={changeHideTankModelUnderArmor}
                      />
                    </div>

                    <div className={styles.row}>
                      <Text>{strings.settings.wireframe_armor}</Text>
                      <Switch
                        checked={wireframe}
                        onCheckedChange={changeWireframe}
                      />
                    </div>

                    <div className={styles.row}>
                      <Text>{strings.settings.opaque_armor}</Text>
                      <Switch checked={opaque} onCheckedChange={changeOpaque} />
                    </div>
                  </div>

                  <div className={styles.group}>
                    <div className={styles.row}>
                      <Text>{strings.settings.developer_mode}</Text>
                      <Switch
                        checked={developerMode}
                        onCheckedChange={(checked) => {
                          App.mutate((draft) => {
                            draft.developerMode = checked;
                          });
                        }}
                      />
                    </div>
                  </div>

                  <div
                    className={classNames(styles.group, styles["signed-in"])}
                  >
                    <div className={styles.row}>
                      <Text className={styles.nickname} />

                      <Button
                        variant="soft"
                        color="red"
                        onClick={signOutWargaming}
                      >
                        {strings.settings.sign_out}
                        <ExitIcon />
                      </Button>
                    </div>
                  </div>
                </div>
              </Dialog.Body>
            </Dialog.Content>
          </Dialog.Overlay>
        </Dialog.Portal>
      </Dialog.Root>
    );
  },
);
