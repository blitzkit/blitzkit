import { useEffect } from "react";
import { fetchPlaylistStats } from "../core/blitzkit/fetchPlaylistStats";
import { App } from "../stores/app";
import { Playlist } from "../stores/playlist";

const TRACKING_INTERVAL = 5 * 1000;

async function updatePlaylist() {
  const id = App.state.logins.wargaming?.id;
  const stats = await fetchPlaylistStats(id);

  Playlist.mutate((draft) => {
    // Reset while the stats were in flight
    if (draft.list === undefined) return;

    for (const entry of draft.list) {
      const now = stats.get(entry.id);

      // Untouched entries keep their identity, so their rows don't re-render
      if (now?.last === entry.now?.last) continue;

      entry.now = now;
    }
  });
}

export function usePlaylistTracking(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;

    let cancelled = false;
    let timeout: ReturnType<typeof setTimeout>;

    // Chained instead of setInterval so a slow update can't overlap the next and resolve after it
    async function track() {
      try {
        await updatePlaylist();
      } finally {
        if (!cancelled) timeout = setTimeout(track, TRACKING_INTERVAL);
      }
    }

    timeout = setTimeout(track, TRACKING_INTERVAL);

    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [enabled]);
}
