import { AssetMangler } from "./assetMangler";
import { ClientProvider } from "../clients/abstract";

export abstract class GameMangler {
  protected abstract clientProvider: ClientProvider;
  protected abstract manglers: AssetMangler[];

  // TODO: cook every version from newest to oldest, then collect garbage
  async mangle() {
    const assets = [];

    for (const mangler of this.manglers) {
      const mangled = await mangler.mangle();
      assets.push(...mangled);
    }
  }
}
