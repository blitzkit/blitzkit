import type { Versions } from "@blitzkit/protos";
import { fetchManifest } from "./fetchManifest";
import { readUsedBlobs } from "./readUsedBlobs";

// What a replaced manifest used, itself included, that no version uses anymore
export async function findOrphans(
  game: string,
  replaced: bigint,
  versions: Versions,
) {
  const manifest = await fetchManifest(game, replaced);
  const used = await readUsedBlobs(game, versions);

  return new Set([replaced, ...Object.values(manifest.blobs)]).difference(used);
}
