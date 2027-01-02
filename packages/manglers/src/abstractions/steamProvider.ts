import { assertSecret, parseGameVersionFile } from "@blitzkit/core";
import type { Source } from "@blitzkit/protos";
import { SteamVFS } from "@blitzkit/vfs";
import { ClientProvider } from "./clientProvider";

export class SteamProvider extends ClientProvider {
  // Manifest IDs by version
  private manifests: Map<string, string>;

  constructor(
    private app: number,
    private depot: number,
    knownManifests: Map<string, string>,
  ) {
    super();

    this.manifests = new Map(knownManifests);
  }

  async versions() {
    const vfs = this.open(null);
    await vfs.init();

    const versionTxt = await vfs.text("Data/version.txt");
    const version = parseGameVersionFile(versionTxt);

    vfs.dispose();
    this.manifests.set(
      `${version.major}.${version.minor}.${version.patch}`,
      vfs.manifestId!,
    );

    return [...this.manifests.keys()];
  }

  async vfs(version: string) {
    const manifest = await this.manifest(version);
    return this.open(manifest);
  }

  async source(version: string) {
    const manifest = await this.manifest(version);

    return {
      source: {
        $case: "steam",
        value: {
          app: this.app,
          depot: this.depot,
          manifest: BigInt(manifest),
        },
      },
    } satisfies Source;
  }

  private async manifest(version: string) {
    if (!this.manifests.has(version)) await this.versions();

    if (!this.manifests.has(version)) {
      throw new Error(`No Steam manifest is known for ${version}`);
    }

    return this.manifests.get(version)!;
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
