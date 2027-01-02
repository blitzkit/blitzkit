import { assertSecret } from "@blitzkit/core";
import { AwsClient } from "aws4fetch";
import { chunk } from "lodash-es";
import { extname } from "node:path/posix";
import {
  BLOB_CACHE_CONTROL,
  CDN_URL,
  CONTENT_TYPES,
  MUTABLE_CACHE_CONTROL,
  UPLOAD_BATCH,
} from "../config/cdn";
import { toHex } from "./toHex";

export interface CDNBlob {
  // Only tells its content type, blobs are named by their digest
  path: string;
  digest: bigint;
  bytes: Uint8Array;
}

// A game's directory in the R2 bucket behind the CDN
export class CDNBucket {
  private client = new AwsClient({
    accessKeyId: assertSecret(import.meta.env.R2_ACCESS_KEY_ID),
    secretAccessKey: assertSecret(import.meta.env.R2_SECRET_ACCESS_KEY),
    service: "s3",
    region: "auto",
  });
  private url = `${assertSecret(import.meta.env.R2_ENDPOINT)}/${assertSecret(import.meta.env.R2_BUCKET)}`;

  constructor(private game: string) {}

  // Skips the blobs the CDN already has
  async uploadBlobs(blobs: CDNBlob[]) {
    for (const batch of chunk(blobs, UPLOAD_BATCH)) {
      await Promise.all(batch.map((blob) => this.uploadBlob(blob)));
    }
  }

  // For files that can change
  async upload(path: string, bytes: Uint8Array) {
    await this.put(path, bytes, this.contentType(path), MUTABLE_CACHE_CONTROL);
    console.log(`Uploaded ${path}`);
  }

  private async uploadBlob({ path, digest, bytes }: CDNBlob) {
    const blobPath = `blobs/${toHex(digest)}`;

    if (await this.has(blobPath)) {
      console.log(`${path} is already uploaded`);
      return;
    }

    await this.put(blobPath, bytes, this.contentType(path), BLOB_CACHE_CONTROL);
    console.log(`Uploaded ${path}`);
  }

  // Asks the CDN because its reads are free, the bucket's aren't
  // TODO: purge deleted blobs from the cache, or they still look uploaded here
  private async has(path: string) {
    const response = await fetch(`${CDN_URL}/${this.game}/${path}`, {
      method: "HEAD",
    });

    if (response.status === 404) return false;

    if (!response.ok) {
      throw new Error(`CDN responded with ${response.status} for ${path}`);
    }

    return true;
  }

  private contentType(path: string) {
    const extension = extname(path);

    if (!CONTENT_TYPES.has(extension)) {
      throw new Error(`No content type for ${path}`);
    }

    return CONTENT_TYPES.get(extension)!;
  }

  private async put(
    path: string,
    bytes: Uint8Array,
    contentType: string,
    cacheControl: string,
  ) {
    const response = await this.client.fetch(
      `${this.url}/${this.game}/${path}`,
      {
        method: "PUT",
        headers: {
          "Content-Type": contentType,
          "Cache-Control": cacheControl,
        },
        body: bytes as Uint8Array<ArrayBuffer>,
      },
    );

    if (!response.ok) {
      const error = await response.text();
      throw new Error(
        `R2 responded with ${response.status} for ${path}: ${error}`,
      );
    }
  }
}
