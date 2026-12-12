import { Playlist } from "../stores/playlist";

// Deferred so hydration matches the server, which has no stored playlist
export function usePlaylistGenerated() {
  return Playlist.useDeferred((state) => state.list !== undefined, false);
}
