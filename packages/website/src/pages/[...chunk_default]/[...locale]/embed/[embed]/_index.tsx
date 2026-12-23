import {
  CodeIcon,
  HeightIcon,
  ImageIcon,
  ResetIcon,
  TimerIcon,
  WidthIcon,
} from "@radix-ui/react-icons";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "../../../../../components/Button";
import { CopyButton } from "../../../../../components/CopyButton";
import { EmbedControlBoolean } from "../../../../../components/EmbedControlBoolean";
import { EmbedControlColor } from "../../../../../components/EmbedControlColor";
import { EmbedControlEnum } from "../../../../../components/EmbedControlEnum";
import { EmbedGenerateURL } from "../../../../../components/EmbedGenerateURL";
import { EmbedImport } from "../../../../../components/EmbedImport";
import { EmbedPreview } from "../../../../../components/EmbedPreview";
import { EmbedControlRadius } from "../../../../../components/EmbedControlRadius";
import { EmbedControlRichText } from "../../../../../components/EmbedControlRichText";
import { EmbedControlSize } from "../../../../../components/EmbedControlSize";
import { EmbedControlSizeWithout0 } from "../../../../../components/EmbedControlSizeWithout0";
import { EmbedControlSlider } from "../../../../../components/EmbedControlSlider";
import { EmbedControlText } from "../../../../../components/EmbedControlText";
import { Heading } from "../../../../../components/Heading";
import { IconButton } from "../../../../../components/IconButton";
import { ScrollerCurtains } from "../../../../../components/ScrollerCurtains";
import { Text } from "../../../../../components/Text";
import {
  EMBED_CONFIGURATIONS,
  extractEmbedConfigDefaults,
} from "../../../../../config/embeds";
import { withErrorWrapper } from "../../../../../hocs/withErrorWrapper";
import {
  LocaleProvider,
  type LocaleAcceptorProps,
} from "../../../../../hooks/useLocale";
import { ScrollerOrientation } from "../../../../../hooks/useScrollerCurtains";
import { useStrings } from "../../../../../hooks/useStrings";
import { EmbedState, type EmbedConfig } from "../../../../../stores/embedState";
import { EmbedItemType } from "../../../../../stores/embedState/constants";
import styles from "./_index.module.css";

export interface EmbedPreviewControllerProps {
  configKey: string;
}

interface PageProps {
  embed: keyof typeof EMBED_CONFIGURATIONS;
}

export const Page = withErrorWrapper(PageContent);

function PageContent({ embed, locale }: PageProps & LocaleAcceptorProps) {
  const config = EMBED_CONFIGURATIONS[embed];

  EmbedState.useInitialization(
    () => extractEmbedConfigDefaults(config),
    import.meta.env.SSR,
  );

  return (
    <LocaleProvider locale={locale}>
      <Content embed={embed} />
    </LocaleProvider>
  );
}

function Content({ embed }: PageProps) {
  const config = EMBED_CONFIGURATIONS[embed] as EmbedConfig;
  const [backgroundImage, setBackgroundImage] = useState(
    "/media/embed-default.webp",
  );
  const fileInput = useRef<HTMLInputElement>(null!);
  const strings = useStrings();

  useEffect(() => {
    fileInput.current = document.createElement("input");
    fileInput.current.type = "file";
    fileInput.current.style.display = "none";
    fileInput.current.accept = "image/*";
    fileInput.current.onchange = (event) => {
      const file = (event.target as HTMLInputElement).files?.[0];
      if (!file) return;
      setBackgroundImage(URL.createObjectURL(file));
    };
  }, []);

  return (
    <div className={styles.page}>
      <div className={styles.stage}>
        <div className={styles.window}>
          <div className={styles.toolbar}>
            <Text lowContrast>{strings.embed.preview.title}</Text>

            <Button
              variant="surface"
              color="gray"
              onClick={() => fileInput.current?.click()}
            >
              <ImageIcon />
              {strings.embed.preview.upload}
            </Button>
          </div>

          <div
            className={styles.preview}
            style={{
              background: `url(${backgroundImage}) center / cover no-repeat`,
            }}
          >
            <EmbedPreview name={embed} />
          </div>
        </div>
      </div>

      <div className={styles.sidebar}>
        <div className={styles.controls}>
          <EmbedImport />

          <Heading size="3" weight="bold">
            {strings.embed.configuration.export.title}
          </Heading>
          <Text size="minor" lowContrast className={styles.description}>
            {strings.embed.configuration.export.description}
          </Text>

          <div className={styles.exports}>
            <EmbedGenerateURL embed={embed} />

            <CopyButton
              variant="surface"
              copy={() =>
                "body { margin: 0; background-color: transparent; overflow: hidden; }"
              }
            >
              <CodeIcon />
              {strings.embed.configuration.export.css}
            </CopyButton>
            <CopyButton
              variant="surface"
              copy={() => `${EmbedState.state.width}`}
            >
              <WidthIcon />
              {strings.embed.configuration.export.width}
            </CopyButton>
            <CopyButton
              variant="surface"
              copy={() => `${EmbedState.state.height}`}
            >
              <HeightIcon />
              {strings.embed.configuration.export.height}
            </CopyButton>
            <CopyButton variant="surface" copy={() => "1"}>
              <TimerIcon />
              {strings.embed.configuration.export.framerate}
            </CopyButton>
          </div>

          <div className={styles.customize}>
            <Heading size="3" weight="bold">
              {strings.embed.configuration.customize.title}
            </Heading>
            <IconButton
              color="red"
              variant="ghost"
              size="minor"
              onClick={() => {
                EmbedState.set(EmbedState.initial);
              }}
            >
              <ResetIcon />
            </IconButton>
          </div>
          <Text size="minor" lowContrast className={styles.description}>
            {strings.embed.configuration.customize.description}
          </Text>

          {Object.keys(config).map((configKey) => {
            const item = config[configKey];
            let control: ReactNode;
            let oneLiner = false;

            switch (item.type) {
              case EmbedItemType.Boolean: {
                control = <EmbedControlBoolean configKey={configKey} />;
                oneLiner = true;
                break;
              }

              case EmbedItemType.Color: {
                control = <EmbedControlColor configKey={configKey} />;
                break;
              }

              case EmbedItemType.Radius: {
                control = <EmbedControlRadius configKey={configKey} />;
                oneLiner = true;
                break;
              }

              case EmbedItemType.Size: {
                control = <EmbedControlSize configKey={configKey} />;
                oneLiner = true;
                break;
              }

              case EmbedItemType.SizeWithout0: {
                control = <EmbedControlSizeWithout0 configKey={configKey} />;
                oneLiner = true;
                break;
              }

              case EmbedItemType.Slider: {
                control = (
                  <EmbedControlSlider configKey={configKey} config={item} />
                );
                oneLiner = true;
                break;
              }

              case EmbedItemType.String: {
                control = <EmbedControlText configKey={configKey} />;
                break;
              }

              case EmbedItemType.RichText: {
                control = <EmbedControlRichText configKey={configKey} />;
                break;
              }

              case EmbedItemType.Enum: {
                control = (
                  <EmbedControlEnum configKey={configKey} config={item} />
                );
                oneLiner = true;
                break;
              }
            }

            return (
              <div
                key={configKey}
                className={styles.option}
                data-one-liner={oneLiner}
                data-pad={item.pad}
              >
                <Text>
                  {
                    (
                      strings.embed.types[embed].options as Record<
                        string,
                        string
                      >
                    )[configKey]
                  }
                </Text>
                <div className={styles.control}>{control}</div>
              </div>
            );
          })}
        </div>

        <ScrollerCurtains orientation={ScrollerOrientation.Vertical} />
      </div>
    </div>
  );
}
