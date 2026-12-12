import { fisherYates } from "@blitzkit/core";
import { api } from "../../api/dynamic";
import { App } from "../../stores/app";
import { Playlist } from "../../stores/playlist";
import { TankFilters } from "../../stores/tankFilters";
import { fetchPlaylistStats } from "./fetchPlaylistStats";
import { filterTanks } from "./filterTanks";

const tankDefinitions = await api.tanks();
const tanks = Object.values(tankDefinitions.tanks);

export async function generatePlaylist() {
  const id = App.state.logins.wargaming?.id;
  const [filtered, stats] = await Promise.all([
    filterTanks(TankFilters.state, tanks, id),
    fetchPlaylistStats(id),
  ]);

  fisherYates(filtered);

  Playlist.mutate((draft) => {
    draft.list = filtered.map((tank) => {
      const then = stats.get(tank.id);

      return { id: tank.id, then, now: then };
    });
  });
}
