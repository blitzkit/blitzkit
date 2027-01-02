import { assertSecret, parseGameVersionFile } from "@blitzkit/core";
import { SteamVFS } from "@blitzkit/vfs";
import { ClientProvider } from "./clientProvider";

export class SteamProvider extends ClientProvider {
  constructor(
    private app: number,
    private depot: number,
    private manifests: Map<string, string>,
  ) {
    super();
  }

  async versions() {
    const vfs = new SteamVFS(
      assertSecret(import.meta.env.STEAM_USERNAME),
      assertSecret(import.meta.env.STEAM_PASSWORD),
      this.app,
      this.depot,
    );

    await vfs.init();

    const versionTxt = await vfs.text("Data/version.txt");
    const version = parseGameVersionFile(versionTxt);

    vfs.dispose();

    return [
      ...this.manifests.keys(),
      `${version.major}.${version.minor}.${version.patch}`,
    ];
  }
}
