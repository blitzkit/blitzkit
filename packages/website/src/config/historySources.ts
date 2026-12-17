import { DescriptionSource } from "@blitzkit/protos";

export const HISTORY_SOURCES = new Map([
  [
    DescriptionSource.DESCRIPTION_SOURCE_BLITZ,
    { game: "blitz", url: "https://wotblitz.com" },
  ],
  [
    DescriptionSource.DESCRIPTION_SOURCE_WOT,
    { game: "wot", url: "https://worldoftanks.com" },
  ],
] as const);
