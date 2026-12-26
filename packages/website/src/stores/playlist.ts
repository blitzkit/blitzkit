import { Soapstone } from "soapstone";

export interface PlaylistStats {
  battles: number;
  wins: number;
  last: number;
}

export interface PlaylistEntry {
  id: number;
  // Career stats when the playlist was made and as last tracked; absent for tanks never played
  then?: PlaylistStats;
  now?: PlaylistStats;
  // Overrides the played state derived from the stats once toggled by hand
  checked?: boolean;
}

export interface Playlist {
  list?: PlaylistEntry[];
}

export const PLAYLIST_PERSISTENCE = "playlist";

export const Playlist = new Soapstone<Playlist>({}, PLAYLIST_PERSISTENCE);

export function isPlaylistEntryPlayed({ checked, then, now }: PlaylistEntry) {
  if (checked !== undefined) return checked;
  if (now === undefined) return false;
  if (then === undefined) return true;

  return now.last > then.last;
}
