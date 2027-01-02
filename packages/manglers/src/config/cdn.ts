export const CDN_URL = "https://gamekit.abhi-deep.com";

// Blobs never change, everything else can
export const BLOB_CACHE_CONTROL = "public, max-age=31536000, immutable";
export const MUTABLE_CACHE_CONTROL = "no-cache";

// By file extension. Cloudflare only compresses types it knows
export const CONTENT_TYPES = new Map([
  [".pb", "application/x-protobuf"],
  [".json", "application/json"],
  [".webp", "image/webp"],
  [".glb", "model/gltf-binary"],
]);

// Finished files are uploaded once either of these is reached
export const MAX_BUFFERED_BLOBS = 2 ** 8;
export const MAX_BUFFERED_BYTES = 2 ** 28;

// Blobs uploaded at once
export const UPLOAD_BATCH = 2 ** 4;

export const DELETE_BATCH = 2 ** 4;

// Manifests downloaded at once
export const MANIFEST_BATCH = 2 ** 4;
