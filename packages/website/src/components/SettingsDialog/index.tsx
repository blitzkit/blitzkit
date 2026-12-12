import { CaretDownIcon, DotFilledIcon } from "@radix-ui/react-icons";
import { useCallback, type ReactNode } from "react";
import type { LocaleOption } from "../../core/i18n/getLocaleOptions";
import { withLocale } from "../../hocs/withLocale";
import { useStrings } from "../../hooks/useStrings";
import { App, ReduceMotion } from "../../stores/app";
import { TankopediaPersistent } from "../../stores/tankopediaPersistent";
import {
  TANKOPEDIA_GRAPHICS,
  TankopediaGraphics,
} from "../../stores/tankopediaPersistent/constants";
import { Dialog } from "../Dialog";
import { LocaleSelect } from "../LocaleSelect";
import { Select } from "../Select";
import { Switch } from "../Switch";
import { Text } from "../Text";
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

    const changeGraphics = useCallback((value: string) => {
      TankopediaPersistent.mutate((draft) => {
        draft.graphics = value as TankopediaGraphics;
      });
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
                <div className={styles.rows}>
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
              </Dialog.Body>
            </Dialog.Content>
          </Dialog.Overlay>
        </Dialog.Portal>
      </Dialog.Root>
    );
  },
);
