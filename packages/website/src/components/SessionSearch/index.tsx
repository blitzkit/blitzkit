import { getTankStats } from "@blitzkit/core";
import { useCallback, useRef, useState } from "react";
import { useErrorBoundary } from "react-error-boundary";
import { withErrorWrapper } from "../../hocs/withErrorWrapper";
import { withLocale } from "../../hocs/withLocale";
import { useSessionStarted } from "../../hooks/useSessionStarted";
import { useStrings } from "../../hooks/useStrings";
import { Session } from "../../stores/session";
import { PlayerSearch, type PlayerSearchResult } from "../PlayerSearch";
import { Section } from "../Section";
import { SessionNoCCDialog } from "../SessionNoCCDialog";
import { Spinner } from "../Spinner";
import { Text } from "../Text";
import styles from "./index.module.css";

export const SessionSearch = withLocale(withErrorWrapper(Content));

function Content() {
  const started = useSessionStarted();

  if (started) return null;

  return <Search />;
}

function Search() {
  const strings = useStrings();
  const { showBoundary } = useErrorBoundary();
  const [showNoCC, setShowNoCC] = useState(false);
  const [pending, setPending] = useState(false);
  // Read synchronously so a second click in the same frame is ignored too
  const pendingRef = useRef(false);

  const startSession = useCallback(
    async ({ account_id: id, region, nickname }: PlayerSearchResult) => {
      const stats = await getTankStats(region, id);

      pendingRef.current = false;
      setPending(false);

      if (stats === null) {
        setShowNoCC(true);

        return;
      }

      Session.mutate((draft) => {
        draft.player = { id, region, nickname, since: Date.now(), stats };
      });
    },
    [],
  );

  const track = useCallback(
    (player: PlayerSearchResult) => {
      if (pendingRef.current) return;

      pendingRef.current = true;
      setPending(true);
      startSession(player).catch(showBoundary);
    },
    [startSession, showBoundary],
  );

  return (
    <Section className={styles.section}>
      <SessionNoCCDialog open={showNoCC} onOpenChange={setShowNoCC} />

      <div className={styles.search}>
        <Text lowContrast align="center">
          {strings.session.lookup}
        </Text>

        <PlayerSearch limit={15} onSelect={track} />

        {pending && (
          <Text lowContrast className={styles.pending}>
            <Spinner />
            {strings.session.loading}
          </Text>
        )}
      </div>
    </Section>
  );
}
