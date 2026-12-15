import { CaretDownIcon, DotFilledIcon, ExitIcon } from "@radix-ui/react-icons";
import { useCallback, type ReactNode } from "react";
import type { LocaleOption } from "../../core/i18n/getLocaleOptions";
import { AuthProvider, signOut } from "../../core/blitzkit/auth";
import { withLocale } from "../../hocs/withLocale";
import { RENDER_BACKEND, RenderBackend } from "../../core/three/renderBackend";
import { useStrings } from "../../hooks/useStrings";
import { App, ReduceMotion } from "../../stores/app";
import {
  GRAPHICS_FEATURES,
  GraphicsFeatures,
  type GraphicsFeature,
} from "../../stores/graphicsFeatures";
import { TankopediaPersistent } from "../../stores/tankopediaPersistent";
import {
  TANKOPEDIA_GRAPHICS,
  TANKOPEDIA_HIGHLIGHT_MODES,
  TankopediaGraphics,
  TankopediaHighlightMode,
} from "../../stores/tankopediaPersistent/constants";
import { Button } from "../Button";
import { Dialog } from "../Dialog";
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
    const graphics = TankopediaPersistent.useDeferred(
      (state) => state.graphics,
      TankopediaGraphics.High,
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

    const webgpu = GraphicsFeatures.useDeferred((state) => state.webgpu, false);
    const features = GraphicsFeatures.useDeferred(
      (state) => state.features,
      null,
    );
    const webgpuSupported =
      typeof navigator !== "undefined" && "gpu" in navigator;
    const webgpuActive = RENDER_BACKEND === RenderBackend.WebGPU;

    const changeWebgpu = useCallback((checked: boolean) => {
      GraphicsFeatures.mutate((draft) => {
        draft.webgpu = checked;
      });
    }, []);
    const changeFeature = useCallback(
      (feature: GraphicsFeature, checked: boolean) => {
        GraphicsFeatures.mutate((draft) => {
          draft.features[feature] = checked;
        });
      },
      [],
    );
    const reload = useCallback(() => {
      location.reload();
    }, []);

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
    const changeGraphics = useCallback((value: string) => {
      TankopediaPersistent.mutate((draft) => {
        draft.graphics = value as TankopediaGraphics;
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
                            <CaretDownIcon />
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
                      <Text>{strings.tanks.graphics.label}</Text>

                      <Select.Root
                        value={graphics}
                        onValueChange={changeGraphics}
                      >
                        <Select.Trigger>
                          <Select.Value />

                          <Select.Icon>
                            <CaretDownIcon />
                          </Select.Icon>
                        </Select.Trigger>

                        <Select.Portal>
                          <Select.Content>
                            <Select.Viewport>
                              {TANKOPEDIA_GRAPHICS.map((value) => (
                                <Select.Item key={value} value={value}>
                                  <Select.ItemIndicator>
                                    <DotFilledIcon />
                                  </Select.ItemIndicator>

                                  <Select.ItemText>
                                    {strings.tanks.graphics[value]}
                                  </Select.ItemText>
                                </Select.Item>
                              ))}
                            </Select.Viewport>
                          </Select.Content>
                        </Select.Portal>
                      </Select.Root>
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
                            <CaretDownIcon />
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
                                    mode={value}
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
                      <Text>{strings.settings.webgpu.label}</Text>
                      <Switch
                        checked={webgpu}
                        disabled={!webgpuSupported}
                        onCheckedChange={changeWebgpu}
                      />
                    </div>

                    {!webgpuSupported && (
                      <Text lowContrast>
                        {strings.settings.webgpu.unsupported}
                      </Text>
                    )}

                    {webgpuSupported && webgpu !== webgpuActive && (
                      <Button variant="soft" onClick={reload}>
                        {strings.settings.webgpu.reload}
                      </Button>
                    )}

                    {!webgpuActive && (
                      <Text lowContrast>
                        {strings.settings.graphics_features.requires_webgpu}
                      </Text>
                    )}

                    {features !== null &&
                      GRAPHICS_FEATURES.map((feature) => (
                        <div className={styles.row} key={feature}>
                          <Text>
                            {strings.settings.graphics_features[feature]}
                          </Text>
                          <Switch
                            checked={features[feature]}
                            disabled={!webgpuActive}
                            onCheckedChange={(checked) =>
                              changeFeature(feature, checked)
                            }
                          />
                        </div>
                      ))}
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
