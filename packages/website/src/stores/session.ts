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
  // Absent until changed: Soapstone merges stored arrays into initial ones by index, so defaults here would bring hidden columns back
  columns?: CompositeStatsKey[];
  player?: SessionPlayer;
}

export const SESSION_PERSISTENCE = "session-5";

export const Session = new Soapstone<Session>({}, SESSION_PERSISTENCE);
