import { OrphanGroup } from "@blitzkit/protos";
import { EIGEN_SCHEMA_VERSION, ORPHAN_GRACE_PERIOD } from "../config/eigen";
import type { CDNBucket } from "./cdnBucket";

// An orphan group that can grow until its version is published
export class OrphanList {
  private blobs = new Set<bigint>();
  // null until there is anything to list
  private path: string | null = null;

  constructor(private bucket: CDNBucket) {}

  async add(digests: Iterable<bigint>) {
    const size = this.blobs.size;

    for (const digest of digests) this.blobs.add(digest);

    if (this.blobs.size === size) return;

    this.path ??= await this.freePath();

    const group = OrphanGroup.create({
      schema_version: EIGEN_SCHEMA_VERSION,
      blobs: [...this.blobs],
    });

    await this.bucket.upload(this.path, OrphanGroup.encode(group).finish());
  }

  async delete() {
    if (this.path === null) return;

    await this.bucket.delete([this.path]);
    console.log(`Deleted ${this.path}`);
  }

  // Groups are named by the second they expire in, which another may have taken
  private async freePath() {
    let expiry = Math.floor(Date.now() / 1000) + ORPHAN_GRACE_PERIOD;

    while (await this.bucket.exists(`orphans/${expiry}.pb`)) expiry++;

    return `orphans/${expiry}.pb`;
  }
}
