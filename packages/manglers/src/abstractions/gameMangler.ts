import { fetchVersions } from "../core/fetchVersions";
import { AssetMangler } from "./assetMangler";
import { ClientProvider } from "./clientProvider";

export abstract class GameMangler {
  // The game's directory on the CDN
  protected abstract game: string;
  protected abstract client: ClientProvider;
  protected abstract manglers: AssetMangler[];

  // TODO: cook every version from newest to oldest, then collect garbage
  async mangle() {
    const versions = await this.client.versions();
    const oldest = versions[0];
    const latest = versions.at(-1)!;

    console.log(
      `Found ${versions.length} versions of ${this.game}, ${oldest} to ${latest}`,
    );

    const published = await fetchVersions(this.game);

    if (!published.versions.some((version) => version.id === latest)) {
      console.log(`${this.game} ${latest} is not on the CDN`);
    }

    // const assets = [];

    // for (const mangler of this.manglers) {
    //   const mangled = await mangler.mangle();
    //   assets.push(...mangled);
    // }
  }
}
