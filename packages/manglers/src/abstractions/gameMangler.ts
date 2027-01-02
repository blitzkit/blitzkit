import { CookRecord, Manifest, Versions } from "@blitzkit/protos";
import { CachedVFS } from "../core/cachedVFS";
import { CDNBucket } from "../core/cdnBucket";
import { createCookRecord } from "../core/createCookRecord";
import { createManifest } from "../core/createManifest";
import { fetchVersions } from "../core/fetchVersions";
import { publishVersion } from "../core/publishVersion";
import { toHex } from "../core/toHex";
import { AssetMangler, type MangledAsset } from "./assetMangler";
import { ClientProvider } from "./clientProvider";

export abstract class GameMangler {
  // The game's directory on the CDN
  protected abstract game: string;
  protected abstract client: ClientProvider;
  protected abstract manglers: AssetMangler<unknown>[];

  // TODO: cook every version from newest to oldest, then collect garbage
  async mangle() {
    const versions = await this.client.versions();
    const oldest = versions[0];
    const latest = versions.at(-1)!;

    console.log(
      `Found ${versions.length} versions of ${this.game}, ${oldest} to ${latest}`,
    );

    const bucket = new CDNBucket(this.game);
    const published = await fetchVersions(this.game);

    let status = "is not on the CDN";
    if (published.versions.some(({ id }) => id === latest)) {
      status = "is already on the CDN";
    }

    // TODO: skip files whose fingerprint is in a cook record
    console.log(`${this.game} ${latest} ${status}, mangling it...`);

    const clientVFS = await this.client.vfs(latest);
    const vfs = new CachedVFS(clientVFS);
    const mangled = new Map<AssetMangler<unknown>, MangledAsset[]>();

    await vfs.init();

    for (const mangler of this.manglers) {
      const assets = await mangler.mangle(vfs);
      mangled.set(mangler, assets);
    }

    vfs.dispose();

    const assets = [...mangled.values()].flat();
    const manifest = createManifest(assets);
    const manifestBytes = Manifest.encode(manifest).finish();
    const manifestDigest = Bun.hash.xxHash64(manifestBytes);

    console.log(
      `manifest: digest ${toHex(manifestDigest)}, ${assets.length} files, ${manifestBytes.length} bytes`,
    );

    const source = await this.client.source(latest);
    const record = createCookRecord(source, manifestDigest, mangled);

    const versionsFile = publishVersion(
      published,
      versions,
      latest,
      manifestDigest,
    );

    // The version switches over with versions.pb, so everything it points to
    // comes first
    // TODO: upload an orphan group of what the old manifest no longer uses
    await bucket.uploadBlobs(assets);
    await bucket.uploadBlobs([
      { path: "manifest.pb", digest: manifestDigest, bytes: manifestBytes },
    ]);
    await bucket.upload("versions.pb", Versions.encode(versionsFile).finish());
    await bucket.upload(
      `records/${latest}.pb`,
      CookRecord.encode(record).finish(),
    );

    console.log(`${this.game} ${latest} is published`);
  }
}
