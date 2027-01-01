import { ClientProvider } from "../clients/abstract";
import { AssetMangler } from "./assetMangler";

export abstract class GameMangler {
  protected abstract client: ClientProvider;
  protected abstract manglers: AssetMangler[];

  // TODO: cook every version from newest to oldest, then collect garbage
  async mangle() {
    const versions = await this.client.versions();

    console.log(versions);

    // const assets = [];

    // for (const mangler of this.manglers) {
    //   const mangled = await mangler.mangle();
    //   assets.push(...mangled);
    // }
  }
}
