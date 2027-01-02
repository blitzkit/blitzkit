import { CookRecord, Manifest, type Source, Versions } from "@blitzkit/protos";
import { isEqual } from "lodash-es";
import { BlobBuffer } from "../core/blobBuffer";
import { CachedVFS } from "../core/cachedVFS";
import { CDNBucket } from "../core/cdnBucket";
import { collectGarbage } from "../core/collectGarbage";
import { CookedFiles } from "../core/cookedFiles";
import { CookRecords } from "../core/cookRecords";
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

// What the versions of one run share
interface CookRun {
  bucket: CDNBucket;
  lock: CookLock;
  // Every supported version, from oldest to latest
  versions: string[];
  cookedFiles: CookedFiles;
  // Replaced whenever a version is published
  published: Versions;
}

export abstract class GameMangler {
  // The game's directory on the CDN
  protected abstract game: string;
  // The oldest version to cook. Anything before it is ignored, its own patches
  // aren't
  protected abstract minimumVersion: string;
  protected abstract client: ClientProvider;
  protected abstract manglers: AssetMangler<unknown>[];

  // From newest to oldest. Each version is published once it's finished, so a run
  // that dies halfway is continued by the next one
  async mangle() {
    const bucket = new CDNBucket(this.game);
    await using lock = await CookLock.acquire(bucket);

    const published = await fetchVersions(this.game);
    const records = await CookRecords.read(bucket);

    for (const [id, { source }] of records.entries(published)) {
      this.client.restore(id, source!);
    }

    const versions = await this.supportedVersions();

    console.log(
      `Found ${versions.length} supported versions of ${this.game}, ${versions[0]} to ${versions.at(-1)!}`,
    );

    for (const id of versions) {
      const source = await this.client.source(id);
      await records.saveSource(id, source);
    }

    const cookedFiles = await CookedFiles.read(this.game, records, published);
    const run: CookRun = { bucket, lock, versions, cookedFiles, published };

    for (const id of versions.toReversed()) await this.cook(id, run);

    await collectGarbage(this.game, bucket, lock, run.published);
  }

  private async cook(id: string, run: CookRun) {
    console.log(`Cooking ${this.game} ${id}`);

    const source = await this.client.source(id);
    const buffer = new BlobBuffer(run.bucket);
    const cooked = new Map<AssetMangler<unknown>, CookedAsset[]>();
    // Opened for the first mangler that isn't up to date, if there is one
    let vfs: CachedVFS | null = null;

    for (const mangler of this.manglers) {
      const upToDate = run.cookedFiles.upToDate(id, source, mangler);

      if (upToDate !== null) {
        cooked.set(mangler, upToDate);
        console.log(`${mangler.name}: up to date, ${upToDate.length} files`);

        continue;
      }

      if (vfs === null) vfs = await this.open(id);

      const assets: CookedAsset[] = [];
      let skipped = 0;

      for await (const batch of mangler.mangle(vfs, run.cookedFiles)) {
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

    if (vfs !== null) {
      vfs.dispose();
      await this.client.assertUnchanged(id);
    }

    await this.publish(id, source, cooked, buffer, run);
  }

  private async open(id: string) {
    const clientVFS = await this.client.vfs(id);
    const vfs = new CachedVFS(clientVFS);

    await vfs.init();

    return vfs;
  }

  private async publish(
    id: string,
    source: Source,
    cooked: Map<AssetMangler<unknown>, CookedAsset[]>,
    buffer: BlobBuffer,
    run: CookRun,
  ) {
    const assets = [...cooked.values()].flat();
    const manifest = createManifest(assets);
    const manifestBytes = Manifest.encode(manifest).finish();
    const manifestDigest = Bun.hash.xxHash64(manifestBytes);

    console.log(
      `manifest: digest ${toHex(manifestDigest)}, ${assets.length} files, ${manifestBytes.length} bytes`,
    );

    const record = createCookRecord(source, manifestDigest, cooked);
    const versionsFile = publishVersion(
      run.published,
      run.versions,
      id,
      manifestDigest,
    );

    if (
      isEqual(versionsFile, run.published) &&
      run.cookedFiles.hasRecord(id, record)
    ) {
      console.log(`Nothing changed in ${this.game} ${id}`);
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

    const replaced = run.published.versions.find(
      (version) => version.id === id,
    );

    if (replaced !== undefined && replaced.manifest !== manifestDigest) {
      await this.orphan(run.bucket, replaced.manifest, versionsFile);
    }

    await run.lock.renew();
    await run.bucket.upload(
      "versions.pb",
      Versions.encode(versionsFile).finish(),
    );
    await buffer.commit();
    await run.bucket.upload(
      `records/${id}.pb`,
      CookRecord.encode(record).finish(),
    );

    run.published = versionsFile;
    run.cookedFiles.add(id, { record, manifest });

    console.log(`${this.game} ${id} is published`);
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
