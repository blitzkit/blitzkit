import { CookRecord, type Source, type Versions } from "@blitzkit/protos";
import { isEqual, sortBy } from "lodash-es";
import { basename } from "node:path/posix";
import { EIGEN_SCHEMA_VERSION } from "../config/eigen";
import type { CDNBucket } from "./cdnBucket";

// Every version's cook record, straight from the bucket since a cached copy may
// be outdated
export class CookRecords {
  private constructor(
    private bucket: CDNBucket,
    private records: Map<string, CookRecord>,
  ) {}

  static async read(bucket: CDNBucket) {
    const paths = await bucket.list("records/");
    const records = new Map<string, CookRecord>();

    for (const path of paths) {
      const bytes = await bucket.read(path);
      records.set(basename(path, ".pb"), CookRecord.decode(bytes));
    }

    return new CookRecords(bucket, records);
  }

  // From oldest to newest, the ones that were never published last
  entries({ versions }: Versions) {
    const order = new Map(versions.map(({ id }, index) => [id, index]));

    return sortBy([...this.records], ([id]) =>
      order.has(id) ? order.get(id)! : versions.length,
    );
  }

  // Steam only tells the ID of its current build, so this comes before cooking,
  // or a cook that fails could lose it
  async saveSource(id: string, source: Source) {
    if (this.records.has(id) && isEqual(this.records.get(id)!.source, source)) {
      return;
    }

    const record = CookRecord.create({
      schema_version: EIGEN_SCHEMA_VERSION,
      source,
    });

    await this.bucket.upload(
      `records/${id}.pb`,
      CookRecord.encode(record).finish(),
    );

    console.log(`Saved the source of ${id}`);
  }
}
