import type {
  CompositeStatsKey,
  IndividualTankStats,
  Region,
} from "@blitzkit/core";
import { Soapstone } from "soapstone";

export interface SessionPlayer {
  id: number;
  region: Region;
  nickname: string;
  since: number;
  // Career stats when the session started, which every later fetch is measured against
  stats: IndividualTankStats[];
}

export interface Session {
  columns: CompositeStatsKey[];
  player?: SessionPlayer;
}

export const SESSION_PERSISTENCE = "session-5";

export const Session = new Soapstone<Session>(
  {
    columns: [
      "cumulative_battles",
      "normalized_wins",
      "cumulative_wn8",
      "normalized_damage_dealt",
    ],
  },
  SESSION_PERSISTENCE,
);
