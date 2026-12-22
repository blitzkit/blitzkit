import { assertSecret } from "@blitzkit/vfs/src/assertSecret";
import { patientFetch } from "../blitzkit/patientFetch";

export enum EncyclopediaGame {
  Blitz = "wotb",
  WorldOfTanks = "wot",
}

export enum EncyclopediaStatus {
  Ok = "ok",
  Error = "error",
}

export interface EncyclopediaVehicle {
  tank_id: number;
  name: string;
  nation: string;
  tier: number;
  tag?: string;
  description: string | null;
}

type EncyclopediaResponse =
  | {
      status: EncyclopediaStatus.Ok;
      data: Record<string, EncyclopediaVehicle | null>;
    }
  | { status: EncyclopediaStatus.Error; error: { message: string } };

const encyclopediaDomains = new Map([
  [EncyclopediaGame.Blitz, "https://api.wotblitz.eu/wotb"],
  [EncyclopediaGame.WorldOfTanks, "https://api.worldoftanks.eu/wot"],
]);

const encyclopediaFields = new Map([
  [EncyclopediaGame.Blitz, "tank_id,name,nation,tier,description"],
  [EncyclopediaGame.WorldOfTanks, "tank_id,tag,name,nation,tier,description"],
]);

export async function fetchEncyclopedia(
  game: EncyclopediaGame,
  language: string,
) {
  const response = await patientFetch(
    `${encyclopediaDomains.get(
      game,
    )!}/encyclopedia/vehicles/?application_id=${assertSecret(
      import.meta.env.PUBLIC_WARGAMING_APPLICATION_ID,
    )}&fields=${encyclopediaFields.get(game)!}&language=${language}`,
  );

  if (!response.ok) {
    throw new Error(
      `Wargaming ${game} encyclopedia (${language}) failed with HTTP ${response.status}`,
    );
  }

  const json = (await response.json()) as EncyclopediaResponse;

  if (json.status !== EncyclopediaStatus.Ok) {
    throw new Error(
      `Wargaming ${game} encyclopedia (${language}) failed with "${json.error.message}"`,
    );
  }

  return Object.values(json.data).filter(
    (vehicle): vehicle is EncyclopediaVehicle => vehicle !== null,
  );
}
