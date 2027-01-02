import type { Versions } from "@blitzkit/protos";
import { chunk, uniq } from "lodash-es";
import { MANIFEST_BATCH } from "../config/cdn";
import { fetchManifest } from "./fetchManifest";

// The digests of every version's manifest and of the files in them. The
// manifests must already be uploaded
export async function readUsedBlobs(game: string, { versions }: Versions) {
  const digests = uniq(versions.map((version) => version.manifest));
  const used = new Set(digests);

  for (const batch of chunk(digests, MANIFEST_BATCH)) {
    const manifests = await Promise.all(
      batch.map((digest) => fetchManifest(game, digest)),
    );

    for (const { blobs } of manifests) {
      for (const digest of Object.values(blobs)) used.add(digest);
    }
  }

  return used;
}
