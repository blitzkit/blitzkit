import { compositeStatsKeys, getTankStats } from "@blitzkit/core";
import { literals } from "@blitzkit/i18n";
import {
  CaretDownIcon,
  CheckIcon,
  Pencil1Icon,
  ReloadIcon,
} from "@radix-ui/react-icons";
import { useCallback, useState } from "react";
import { useErrorBoundary } from "react-error-boundary";
import { withErrorWrapper } from "../../hocs/withErrorWrapper";
import { withLocale } from "../../hocs/withLocale";
import { useLocale } from "../../hooks/useLocale";
import { useSessionStarted } from "../../hooks/useSessionStarted";
import { useStrings } from "../../hooks/useStrings";
import { Session } from "../../stores/session";
import { Button } from "../Button";
import { DropdownMenu } from "../DropdownMenu";
import { Section } from "../Section";
import { SessionNoCCDialog } from "../SessionNoCCDialog";
import { Spinner } from "../Spinner";
import { Text } from "../Text";
import styles from "./index.module.css";

export const SessionControls = withLocale(withErrorWrapper(Content));

function Content() {
  const started = useSessionStarted();

  if (!started) return null;

  return (
    <Section>
      <Controls />
    </Section>
  );
}

function Controls() {
  const strings = useStrings();
  const locale = useLocale();
  const player = Session.use((state) => state.player!);
  const { showBoundary } = useErrorBoundary();
  const [showNoCC, setShowNoCC] = useState(false);
  const [resetting, setResetting] = useState(false);

  const resetSession = useCallback(async () => {
    const stats = await getTankStats(player.region, player.id);

    setResetting(false);

    if (stats === null) {
      setShowNoCC(true);

      return;
    }

    Session.mutate((draft) => {
      // Player changed while the fetch was in flight
      if (
        draft.player === undefined ||
        draft.player.id !== player.id ||
        draft.player.region !== player.region
      ) {
        return;
      }

      draft.player.since = Date.now();
      draft.player.stats = stats;
    });
  }, [player.region, player.id]);

  const reset = useCallback(() => {
    setResetting(true);
    resetSession().catch(showBoundary);
  }, [resetSession, showBoundary]);

  return (
    <div className={styles.controls}>
      <SessionNoCCDialog open={showNoCC} onOpenChange={setShowNoCC} />

      <div className={styles.tracking}>
        <Spinner />
        <Text lowContrast>
          {literals(strings.session.tracking, {
            name: player.nickname,
            time: new Date(player.since).toLocaleString(locale),
          })}
        </Text>
      </div>

      <div className={styles.buttons}>
        <Button
          variant="surface"
          color="red"
          disabled={resetting}
          onClick={reset}
        >
          <ReloadIcon />
          {strings.session.reset}
        </Button>

        <Columns />

        <Button
          variant="solid"
          onClick={() => {
            Session.mutate((draft) => {
              draft.player = undefined;
            });
          }}
        >
          <Pencil1Icon />
          {strings.session.change}
        </Button>
      </div>
    </div>
  );
}

function Columns() {
  const strings = useStrings();
  const columns = Session.use((state) => state.columns);

  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild>
        <Button variant="surface">
          {strings.session.columns}
          <CaretDownIcon />
        </Button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content>
          {compositeStatsKeys.map((key) => (
            <DropdownMenu.CheckboxItem
              key={key}
              checked={columns.includes(key)}
              // Stays open so several columns can be toggled in one go
              onSelect={(event) => event.preventDefault()}
              onCheckedChange={(checked) => {
                Session.mutate((draft) => {
                  if (checked) {
                    draft.columns.push(key);
                  } else {
                    draft.columns.splice(draft.columns.indexOf(key), 1);
                  }
                });
              }}
            >
              <DropdownMenu.ItemIndicator>
                <CheckIcon />
              </DropdownMenu.ItemIndicator>

              {strings.common.composite_stats[key]}
            </DropdownMenu.CheckboxItem>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
