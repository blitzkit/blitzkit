import { getTankStats, type IndividualTankStats } from "@blitzkit/core";
import { useEffect, useState } from "react";
import { useErrorBoundary } from "react-error-boundary";
import type { SessionPlayer } from "../stores/session";

const TRACKING_INTERVAL = 5 * 1000;

export interface SessionStats {
  // null until the first visible fetch lands; a later hidden fetch keeps the last stats seen
  stats: IndividualTankStats[] | null;
  hidden: boolean;
}

// The player's latest career stats, refetched while mounted
export function useSessionStats({ id, region }: SessionPlayer) {
  const { showBoundary } = useErrorBoundary();
  const [stats, setStats] = useState<IndividualTankStats[] | null>(null);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let timeout: ReturnType<typeof setTimeout>;

    setStats(null);
    setHidden(false);

    // Chained instead of setInterval so a slow fetch can't overlap the next and resolve after it
    async function track() {
      const latest = await getTankStats(region, id);

      if (cancelled) return;

      setHidden(latest === null);

      if (latest !== null) setStats(latest);

      timeout = setTimeout(poll, TRACKING_INTERVAL);
    }

    // A failed fetch stops tracking and shows the error screen, whose retry remounts the hook
    function poll() {
      track().catch(showBoundary);
    }

    poll();

    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [id, region, showBoundary]);

  return { stats, hidden } satisfies SessionStats;
}
