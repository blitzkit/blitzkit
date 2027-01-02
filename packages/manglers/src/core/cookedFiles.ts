import type { CookRecord, Manifest, Source, Versions } from "@blitzkit/protos";
import { isEqual } from "lodash-es";
import type { AssetMangler, CookedAsset } from "../abstractions/assetMangler";
import type { CookRecords } from "./cookRecords";
import { fetchManifest } from "./fetchManifest";
import { toHex } from "./toHex";

interface CookedVersion {
  record: CookRecord;
  manifest: Manifest;
}

// What every published version's files were made from, so none is made twice
export class CookedFiles {
  private versions = new Map<string, CookedVersion>();
  private digests = new Map<string, bigint>();

  private constructor() {}

  static async read(game: string, records: CookRecords, published: Versions) {
    const files = new CookedFiles();

    for (const [id, record] of records.entries(published)) {
      const version = published.versions.find((version) => version.id === id);

      // The run that wrote the manifest or the source died before it was done
      if (
        version === undefined ||
        record.manifest_digest !== version.manifest
      ) {
        console.log(`The cook record of ${id} is unfinished, ignoring it`);
        continue;
      }

      const manifest = await fetchManifest(game, version.manifest);

      files.add(id, { record, manifest });
    }

    return files;
  }

  private static key(mangler: string, path: string, fingerprint: bigint) {
    return `${mangler}-${path}-${toHex(fingerprint)}`;
  }

  // The digest of the file, or null if it was never made from the same inputs
  find(mangler: string, path: string, fingerprint: bigint) {
    const key = CookedFiles.key(mangler, path, fingerprint);

    if (!this.digests.has(key)) return null;

    return this.digests.get(key)!;
  }

  // Everything the mangler made for a version, or null if it could make
  // something else now. Strings from the web can change at any time, but only to
  // gain new ones that no older version needs
  upToDate(id: string, source: Source, mangler: AssetMangler<unknown>) {
    if (!this.versions.has(id)) return null;

    const { record, manifest } = this.versions.get(id)!;

    // Steam can replace a build without changing its version
    if (!isEqual(record.source, source)) return null;
    if (!(mangler.name in record.manglers)) return null;

    const { version, fingerprints } = record.manglers[mangler.name];

    if (version !== mangler.version) return null;

    return Object.entries(fingerprints).map(([path, fingerprint]) => ({
      path,
      fingerprint,
      digest: manifest.blobs[path],
    })) satisfies CookedAsset[];
  }

  hasRecord(id: string, record: CookRecord) {
    if (!this.versions.has(id)) return false;

    return isEqual(this.versions.get(id)!.record, record);
  }

  add(id: string, version: CookedVersion) {
    this.versions.set(id, version);

    for (const [mangler, { fingerprints }] of Object.entries(
      version.record.manglers,
    )) {
      for (const [path, fingerprint] of Object.entries(fingerprints)) {
        this.digests.set(
          CookedFiles.key(mangler, path, fingerprint),
          version.manifest.blobs[path],
        );
      }
    }
  }
}
