import { CookRecord, ManglerRecord, type Source } from "@blitzkit/protos";
import type { AssetMangler, MangledAsset } from "../abstractions/assetMangler";
import { EIGEN_SCHEMA_VERSION } from "../config/eigen";

export function createCookRecord(
  source: Source,
  manifestDigest: bigint,
  mangled: Map<AssetMangler<unknown>, MangledAsset[]>,
) {
  const record = CookRecord.create({
    schema_version: EIGEN_SCHEMA_VERSION,
    manifest_digest: manifestDigest,
    source,
  });

  for (const [mangler, assets] of mangled) {
    if (mangler.name in record.manglers) {
      throw new Error(`Several manglers are named "${mangler.name}"`);
    }

    const manglerRecord = ManglerRecord.create({ version: mangler.version });

    for (const { path, fingerprint } of assets) {
      manglerRecord.fingerprints[path] = fingerprint;
    }

    record.manglers[mangler.name] = manglerRecord;
  }

  return record;
}
