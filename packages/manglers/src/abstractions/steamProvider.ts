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
    const vfs = this.open(null);
    await vfs.init();

    const versionTxt = await vfs.text("Data/version.txt");
    const version = parseGameVersionFile(versionTxt);

    vfs.dispose();

    return [
      ...this.manifests.keys(),
      `${version.major}.${version.minor}.${version.patch}`,
    ];
  }

  async vfs(version: string) {
    let manifest: string | null = null;
    if (this.manifests.has(version)) manifest = this.manifests.get(version)!;

    return this.open(manifest);
  }

  // null opens the current version
  private open(manifest: string | null) {
    return new SteamVFS(
      assertSecret(import.meta.env.STEAM_USERNAME),
      assertSecret(import.meta.env.STEAM_PASSWORD),
      this.app,
      this.depot,
      manifest,
    );
  }
}
