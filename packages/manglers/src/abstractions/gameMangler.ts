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

    const vfs = await this.client.vfs(latest);
    const assets: MangledAsset[] = [];

    await vfs.init();

    for (const mangler of this.manglers) {
      const mangled = await mangler.mangle(vfs);
      assets.push(...mangled);
    }

    vfs.dispose();

    // TODO: upload the assets
    for (const asset of assets) {
      console.log(
        `${asset.path}: fingerprint ${toHex(asset.fingerprint)}, digest ${toHex(asset.digest)}, ${asset.bytes.length} bytes`,
      );
    }
  }
}
