import { Manifest } from "@blitzkit/protos";
import { CDN_URL } from "../config/cdn";
import { toHex } from "./toHex";

export async function fetchManifest(game: string, digest: bigint) {
  const hex = toHex(digest);
  const response = await fetch(`${CDN_URL}/${game}/blobs/${hex}`);

  if (!response.ok) {
    throw new Error(
      `CDN responded with ${response.status} for manifest ${hex} of ${game}`,
    );
  }

  const bytes = await response.bytes();

  return Manifest.decode(bytes);
}
