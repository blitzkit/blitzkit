export interface Season {
  name: string;
  position: string;
}

// Seasons start a month early, so winter covers november to january
export const SEASONS: Season[] = [
  {
    name: "winter",
    position: "bottom",
  },
  {
    name: "spring",
    position: "bottom",
  },
  {
    name: "summer",
    position: "bottom",
  },
  {
    name: "fall",
    position: "bottom",
  },
];

const month = new Date().getMonth();

// Read once per build so pages built on either side of a season change agree
export const CURRENT_SEASON = SEASONS[Math.floor(((month + 2) % 12) / 3)];
