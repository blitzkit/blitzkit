import { Manifest } from "@blitzkit/protos";
import { sortBy } from "lodash-es";
import type { MangledAsset } from "../abstractions/assetMangler";
import { EIGEN_SCHEMA_VERSION } from "../config/eigen";

export function createManifest(assets: MangledAsset[]) {
  const manifest = Manifest.create({ schema_version: EIGEN_SCHEMA_VERSION });

  // Sorted so the same blobs always give the same digest
  for (const { path, digest } of sortBy(assets, (asset) => asset.path)) {
    if (path in manifest.blobs) {
      throw new Error(`Several manglers made "${path}"`);
    }

    manifest.blobs[path] = digest;
  }

  return manifest;
}
