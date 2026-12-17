import { EncyclopediaGame } from "@blitzkit/core";
import { DescriptionSource } from "@blitzkit/protos";

export const HISTORY_SOURCES = new Map([
  [
    DescriptionSource.DESCRIPTION_SOURCE_BLITZ,
    { game: EncyclopediaGame.Blitz, url: "https://wotblitz.com" },
  ],
  [
    DescriptionSource.DESCRIPTION_SOURCE_WOT,
    { game: EncyclopediaGame.WorldOfTanks, url: "https://worldoftanks.com" },
  ],
]);
