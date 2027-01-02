import { Manifest } from "@blitzkit/protos";
import { CachedVFS } from "../core/cachedVFS";
import { createCookRecord } from "../core/createCookRecord";
import { createManifest } from "../core/createManifest";
import { fetchVersions } from "../core/fetchVersions";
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

    const published = await fetchVersions(this.game);

    if (published.versions.some((version) => version.id === latest)) return;

    console.log(`${this.game} ${latest} is not on the CDN, mangling it...`);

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

    // TODO: upload the assets, the manifest, versions.pb, then the record
  }
}
