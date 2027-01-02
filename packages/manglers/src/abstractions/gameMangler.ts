import { CookRecord, Manifest, Versions } from "@blitzkit/protos";
import { isEqual } from "lodash-es";
import { BlobBuffer } from "../core/blobBuffer";
import { CachedVFS } from "../core/cachedVFS";
import { CDNBucket } from "../core/cdnBucket";
import { collectGarbage } from "../core/collectGarbage";
import { CookedFiles } from "../core/cookedFiles";
import { CookLock } from "../core/cookLock";
import { createCookRecord } from "../core/createCookRecord";
import { createManifest } from "../core/createManifest";
import { fetchVersions } from "../core/fetchVersions";
import { findOrphans } from "../core/findOrphans";
import { OrphanList } from "../core/orphanList";
import { publishVersion } from "../core/publishVersion";
import { toHex } from "../core/toHex";
import { AssetMangler, type CookedAsset } from "./assetMangler";
import { ClientProvider } from "./clientProvider";

export abstract class GameMangler {
  // The game's directory on the CDN
  protected abstract game: string;
  // The oldest version to cook. Anything before it is ignored, its own patches
  // aren't
  protected abstract minimumVersion: string;
  protected abstract client: ClientProvider;
  protected abstract manglers: AssetMangler<unknown>[];

  // TODO: cook every version from newest to oldest
  async mangle() {
    const bucket = new CDNBucket(this.game);
    await using lock = await CookLock.acquire(bucket);

    const versions = await this.supportedVersions();
    const oldest = versions[0];
    const latest = versions.at(-1)!;

    console.log(
      `Found ${versions.length} supported versions of ${this.game}, ${oldest} to ${latest}`,
    );

    const published = await fetchVersions(this.game);

    let status = "is not on the CDN";
    if (published.versions.some(({ id }) => id === latest)) {
      status = "is already on the CDN";
    }

    console.log(`${this.game} ${latest} ${status}, mangling it...`);

    const cookedFiles = await CookedFiles.read(this.game, bucket, published);
    const source = await this.client.source(latest);
    const clientVFS = await this.client.vfs(latest);
    const vfs = new CachedVFS(clientVFS);
    const buffer = new BlobBuffer(bucket);
    const cooked = new Map<AssetMangler<unknown>, CookedAsset[]>();

    await vfs.init();

    for (const mangler of this.manglers) {
      const upToDate = cookedFiles.upToDate(latest, source, mangler);

      if (upToDate !== null) {
        cooked.set(mangler, upToDate);
        console.log(`${mangler.name}: up to date, ${upToDate.length} files`);

        continue;
      }

      const assets: CookedAsset[] = [];

      let skipped = 0;

      for await (const batch of mangler.mangle(vfs, cookedFiles)) {
        for (const { path, fingerprint, digest, bytes } of batch) {
          assets.push({ path, fingerprint, digest });

          if (bytes === null) skipped++;
          else await buffer.add({ path, digest, bytes });
        }
      }

      console.log(
        `${mangler.name}: made ${assets.length - skipped} files, skipped ${skipped}`,
      );

      cooked.set(mangler, assets);
    }

    vfs.dispose();
    await this.client.assertUnchanged(latest);

    const assets = [...cooked.values()].flat();
    const manifest = createManifest(assets);
    const manifestBytes = Manifest.encode(manifest).finish();
    const manifestDigest = Bun.hash.xxHash64(manifestBytes);

    console.log(
      `manifest: digest ${toHex(manifestDigest)}, ${assets.length} files, ${manifestBytes.length} bytes`,
    );

    const record = createCookRecord(source, manifestDigest, cooked);

    const versionsFile = publishVersion(
      published,
      versions,
      latest,
      manifestDigest,
    );

    if (
      isEqual(versionsFile, published) &&
      cookedFiles.hasRecord(latest, record)
    ) {
      console.log(`Nothing changed in ${this.game} ${latest}`);
      await collectGarbage(this.game, bucket, lock, versionsFile);

      return;
    }

    // The version switches over with versions.pb, so everything it points to
    // comes first
    await buffer.add({
      path: "manifest.pb",
      digest: manifestDigest,
      bytes: manifestBytes,
    });
    await buffer.flush();

    const replaced = published.versions.find(({ id }) => id === latest);

    if (replaced !== undefined && replaced.manifest !== manifestDigest) {
      await this.orphan(bucket, replaced.manifest, versionsFile);
    }

    await lock.renew();
    await bucket.upload("versions.pb", Versions.encode(versionsFile).finish());
    await buffer.commit();
    await bucket.upload(
      `records/${latest}.pb`,
      CookRecord.encode(record).finish(),
    );

    console.log(`${this.game} ${latest} is published`);

    await collectGarbage(this.game, bucket, lock, versionsFile);
  }

  private async supportedVersions() {
    const versions = await this.client.versions();
    const minimum = versions.indexOf(this.minimumVersion);

    if (minimum === -1) {
      throw new Error(`${this.game} has no version ${this.minimumVersion}`);
    }

    return versions.slice(minimum);
  }

  private async orphan(
    bucket: CDNBucket,
    replaced: bigint,
    versions: Versions,
  ) {
    const orphans = await findOrphans(this.game, replaced, versions);

    if (orphans.size === 0) return;

    const list = new OrphanList(bucket);

    await list.add(orphans);
    console.log(`${orphans.size} blobs are no longer used`);
  }
}
