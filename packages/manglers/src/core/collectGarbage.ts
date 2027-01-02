import { OrphanGroup, type Versions } from "@blitzkit/protos";
import { partition } from "lodash-es";
import { basename } from "node:path/posix";
import type { CDNBucket } from "./cdnBucket";
import type { CookLock } from "./cookLock";
import { readUsedBlobs } from "./readUsedBlobs";

// Deletes the blobs of expired orphan groups. Groups only list suspects: a
// version may have started using a blob again, or never stopped if the cook that
// listed it died
export async function collectGarbage(
  game: string,
  bucket: CDNBucket,
  lock: CookLock,
  versions: Versions,
) {
  const now = Date.now() / 1000;
  const paths = await bucket.list("orphans/");
  const [expired, waiting] = partition(
    paths,
    (path) => Number(basename(path, ".pb")) <= now,
  );

  if (expired.length === 0) return;

  const used = await readUsedBlobs(game, versions);
  const suspects = await readGroups(bucket, expired);
  const postponed = await readGroups(bucket, waiting);
  const garbage = suspects.difference(used).difference(postponed);

  await lock.renew();

  // Groups go last, so a run that dies here is picked up by the next one
  await bucket.deleteBlobs([...garbage]);
  await bucket.delete(expired);

  console.log(
    `Deleted ${garbage.size} blobs from ${expired.length} expired orphan groups`,
  );
}

async function readGroups(bucket: CDNBucket, paths: string[]) {
  const digests = new Set<bigint>();

  for (const path of paths) {
    const bytes = await bucket.read(path);
    const group = OrphanGroup.decode(bytes);

    for (const digest of group.blobs) digests.add(digest);
  }

  return digests;
}
