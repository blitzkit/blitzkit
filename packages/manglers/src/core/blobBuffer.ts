import { MAX_BUFFERED_BLOBS, MAX_BUFFERED_BYTES } from "../config/cdn";
import type { CDNBlob, CDNBucket } from "./cdnBucket";
import { OrphanList } from "./orphanList";

// Holds the blobs of a run until there are enough to upload. What it uploads is
// listed as orphans first, so garbage collection finds it if the run dies before
// any version uses it
export class BlobBuffer {
  private blobs = new Map<bigint, CDNBlob>();
  private bytes = 0;
  private unused: OrphanList;

  constructor(private bucket: CDNBucket) {
    this.unused = new OrphanList(bucket);
  }

  async add(blobs: CDNBlob[]) {
    for (const blob of blobs) {
      if (this.blobs.has(blob.digest)) continue;

      this.blobs.set(blob.digest, blob);
      this.bytes += blob.bytes.length;
    }

    if (
      this.blobs.size >= MAX_BUFFERED_BLOBS ||
      this.bytes >= MAX_BUFFERED_BYTES
    ) {
      await this.flush();
    }
  }

  async flush() {
    const missing = await this.bucket.missingBlobs([...this.blobs.values()]);

    await this.unused.add(missing.map(({ digest }) => digest));
    await this.bucket.uploadBlobs(missing);

    this.blobs.clear();
    this.bytes = 0;
  }

  // Call it once a published version uses everything that was uploaded
  async commit() {
    await this.unused.delete();
  }
}
