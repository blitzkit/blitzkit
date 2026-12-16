import type { Season } from "../../config/seasons";

export const SEASON_HEROS = "src/media/heros";

export async function seasonHeroPath(season: Season) {
  const path = `${SEASON_HEROS}/${season.name}.jpg`;
  const exists = await Bun.file(path).exists();

  if (!exists) throw new Error(`Missing hero for season "${season.name}"`);

  return path;
}
