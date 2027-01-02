import { assertSecret, parseGameVersionFile } from "@blitzkit/core";
import type { Source } from "@blitzkit/protos";
import { LocalVFS, SteamVFS } from "@blitzkit/vfs";
import { findSteamInstall } from "../core/findSteamInstall";
import { ClientProvider } from "./clientProvider";

export class SteamProvider extends ClientProvider {
  // Manifest IDs by version
  private manifests: Map<string, string>;
  // Looking up the current version takes a login, so it's only done once
  private listing: Promise<string[]> | null = null;
  // Versions that were opened from the local install
  private local = new Set<string>();

  constructor(
    private app: number,
    private depot: number,
    knownManifests: Map<string, string>,
  ) {
    super();

    this.manifests = new Map(knownManifests);
  }

  async versions() {
    if (this.listing === null) this.listing = this.list();

    return await this.listing;
  }

  private async list() {
    const vfs = this.open(null);
    await vfs.init();

    const versionTxt = await vfs.text("Data/version.txt");
    const version = parseGameVersionFile(versionTxt);

    vfs.dispose();
    this.manifests.set(
      `${version.major}.${version.minor}.${version.patch}`,
      vfs.manifestId!,
    );

    return [...this.manifests.keys()].sort(Bun.semver.order);
  }

  async vfs(version: string) {
    const manifest = await this.manifest(version);
    const install = await this.install(manifest);

    if (install === null) {
      console.log(`Downloading ${version} from Steam`);
      return this.open(manifest);
    }

    console.log(`Reading ${version} from ${install}`);
    this.local.add(version);

    return new LocalVFS(install);
  }

  // Steam can update the install while it's being read
  override async assertUnchanged(version: string) {
    if (!this.local.has(version)) return;

    const manifest = await this.manifest(version);
    const install = await this.install(manifest);

    if (install === null) {
      throw new Error(`Steam changed the install of ${version} during the run`);
    }
  }

  override restore(version: string, { source }: Source) {
    if (source === undefined || source.$case !== "steam") return;

    const { app, depot, manifest } = source.value;

    if (app !== this.app || depot !== this.depot) return;

    this.manifests.set(version, manifest.toString());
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

  // Only machines with Steam have a library
  private async install(manifest: string) {
    const library = import.meta.env.STEAM_LIBRARY;

    if (library === undefined) return null;

    return await findSteamInstall(library, this.app, this.depot, manifest);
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
