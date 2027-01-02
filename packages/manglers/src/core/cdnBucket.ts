import { assertSecret } from "@blitzkit/core";
import { AwsClient } from "aws4fetch";
import { chunk } from "lodash-es";
import { extname } from "node:path/posix";
import {
  BLOB_CACHE_CONTROL,
  CDN_URL,
  CONTENT_TYPES,
  MUTABLE_CACHE_CONTROL,
  DELETE_BATCH,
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
  private bucket = assertSecret(import.meta.env.R2_BUCKET);
  private endpoint = assertSecret(import.meta.env.R2_ENDPOINT);
  private credentials = {
    accessKeyId: assertSecret(import.meta.env.R2_ACCESS_KEY_ID),
    secretAccessKey: assertSecret(import.meta.env.R2_SECRET_ACCESS_KEY),
    region: "auto",
  };

  private s3 = new Bun.S3Client({
    ...this.credentials,

    bucket: this.bucket,
    endpoint: this.endpoint,
  });
  // Only for uploads, Bun's client can't set Cache-Control
  private aws = new AwsClient({
    ...this.credentials,

    service: "s3",
  });

  constructor(private game: string) {}

  async missingBlobs(blobs: CDNBlob[]) {
    const missing: CDNBlob[] = [];

    for (const batch of chunk(blobs, UPLOAD_BATCH)) {
      await Promise.all(
        batch.map(async (blob) => {
          const exists = await this.hasBlob(blob);

          if (exists) console.log(`${blob.path} is already uploaded`);
          else missing.push(blob);
        }),
      );
    }

    return missing;
  }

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

  async read(path: string) {
    return await this.s3.file(this.key(path)).bytes();
  }

  // With the tag that `replace` takes
  async readTagged(path: string) {
    const response = await this.request(path, { method: "GET" });

    if (response.status === 404) return null;

    await this.assertOk(response, path);

    const bytes = await response.bytes();
    const etag = response.headers.get("ETag")!;

    return { bytes, etag };
  }

  // Writes a file only if it still has this tag, or if it doesn't exist for a
  // null one. Returns the new tag, or null if it was too late
  async replace(path: string, bytes: Uint8Array, etag: string | null) {
    const headers = new Headers({
      "Content-Type": this.contentType(path),
      "Cache-Control": MUTABLE_CACHE_CONTROL,
    });

    if (etag === null) headers.set("If-None-Match", "*");
    else headers.set("If-Match", etag);

    const response = await this.request(path, {
      method: "PUT",
      headers,
      body: bytes as Uint8Array<ArrayBuffer>,
    });

    if (response.status === 412) return null;

    await this.assertOk(response, path);

    return response.headers.get("ETag")!;
  }

  async exists(path: string) {
    return await this.s3.exists(this.key(path));
  }

  async list(prefix: string) {
    const paths: string[] = [];
    let continuationToken: string | undefined;

    while (true) {
      const page = await this.s3.list({
        prefix: this.key(prefix),
        continuationToken,
      });

      for (const { key } of page.contents ?? []) {
        paths.push(key.slice(this.key("").length));
      }

      if (page.isTruncated !== true) return paths;

      continuationToken = page.nextContinuationToken;
    }
  }

  async deleteBlobs(digests: bigint[]) {
    await this.delete(digests.map((digest) => this.blobPath(digest)));
  }

  async delete(paths: string[]) {
    for (const batch of chunk(paths, DELETE_BATCH)) {
      await Promise.all(batch.map((path) => this.s3.delete(this.key(path))));
    }
  }

  private key(path: string) {
    return `${this.game}/${path}`;
  }

  private blobPath(digest: bigint) {
    return `blobs/${toHex(digest)}`;
  }

  private async uploadBlob({ path, digest, bytes }: CDNBlob) {
    await this.put(
      this.blobPath(digest),
      bytes,
      this.contentType(path),
      BLOB_CACHE_CONTROL,
    );
    console.log(`Uploaded ${path}`);
  }

  // The CDN never caches a 404, so that answer is final. Its cache can still have
  // blobs that were deleted though, so only the bucket can confirm the rest
  private async hasBlob({ digest }: CDNBlob) {
    const path = this.blobPath(digest);
    const response = await fetch(`${CDN_URL}/${this.key(path)}`, {
      method: "HEAD",
    });

    if (response.status === 404) return false;

    return await this.exists(path);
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
    const response = await this.request(path, {
      method: "PUT",
      headers: { "Content-Type": contentType, "Cache-Control": cacheControl },
      body: bytes as Uint8Array<ArrayBuffer>,
    });

    await this.assertOk(response, path);
  }

  private async request(path: string, init: RequestInit) {
    return await this.aws.fetch(
      `${this.endpoint}/${this.bucket}/${this.key(path)}`,
      init,
    );
  }

  private async assertOk(response: Response, path: string) {
    if (response.ok) return;

    const error = await response.text();

    throw new Error(
      `R2 responded with ${response.status} for ${path}: ${error}`,
    );
  }
}
