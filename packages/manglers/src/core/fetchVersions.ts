import { Versions } from "@blitzkit/protos";
import { CDN_URL } from "../config/cdn";

export async function fetchVersions(game: string) {
  const response = await fetch(`${CDN_URL}/${game}/versions.pb`);

  // Nothing was ever published for this game
  if (response.status === 404) return Versions.create();

  if (!response.ok) {
    throw new Error(
      `CDN responded with ${response.status} for the versions of ${game}`,
    );
  }

  const bytes = await response.bytes();

  return Versions.decode(bytes);
}
