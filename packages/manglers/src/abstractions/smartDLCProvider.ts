import { SmartDLCVFS } from "@blitzkit/closed/src/dava/smartDLCVFS";
import type { SmartDLCYaml } from "@blitzkit/core";
import type { Source } from "@blitzkit/protos";
import { MixedVFS } from "@blitzkit/vfs";
import { range } from "lodash-es";
import { parse as parseYaml } from "yaml";
import type { GameServers } from "../core/gameServers";
import { PatchedStringsVFS } from "../core/patchedStringsVFS";
import { ClientProvider } from "./clientProvider";

const PATCH_SEPARATOR = "-patch.";

// Adds the SmartDLC patches of every version of another provider
export class SmartDLCProvider extends ClientProvider {
  constructor(
    private provider: ClientProvider,
    private servers: GameServers,
  ) {
    super();
  }

  // Don't sort these with semver, it puts 1.0.0-patch.1 before 1.0.0
  async versions() {
    const versions = await this.provider.versions();
    const patched = await Promise.all(
      versions.map(async (version) => {
        const patches = await this.patches(version);
        return [version, ...patches];
      }),
    );

    return patched.flat();
  }

  async vfs(version: string) {
    const [base, patch] = version.split(PATCH_SEPARATOR);
    const baseVFS = await this.provider.vfs(base);

    if (!version.includes(PATCH_SEPARATOR)) return baseVFS;

    // Every patch builds on the ones before it
    const patches = await Promise.all(
      range(1, Number(patch) + 1).map((patch) => this.patch(base, patch)),
    );
    const { smartDlcUrls } = await this.servers.common();
    const [url] = smartDlcUrls;

    const packs = patches.map(({ dx11 }) => new SmartDLCVFS(`${url}/${dx11}`));
    const patchedVFS = new MixedVFS([...packs.reverse(), baseVFS]);
    const strings = patches
      .map((patch) => patch.dynamicContentLocalizationsDir)
      .filter((folder) => folder !== undefined)
      .map((folder) => `${url}/${folder}`);

    if (strings.length === 0) return patchedVFS;

    return new MixedVFS([
      new PatchedStringsVFS(patchedVFS, strings),
      patchedVFS,
    ]);
  }

  override async assertUnchanged(version: string) {
    const [base] = version.split(PATCH_SEPARATOR);
    await this.provider.assertUnchanged(base);
  }

  override restore(version: string, source: Source) {
    const [base] = version.split(PATCH_SEPARATOR);
    this.provider.restore(base, source);
  }

  // The version's name already says which patches go on top of the base
  async source(version: string) {
    const [base] = version.split(PATCH_SEPARATOR);
    return await this.provider.source(base);
  }

  // TODO: pick the pack by the textures of the base client, iOS ones aren't dx11
  private async patch(version: string, patch: number) {
    const url = await this.patchUrl(version, patch);
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(
        `SmartDLC responded with ${response.status} for patch ${patch} of ${version}`,
      );
    }

    const text = await response.text();

    return parseYaml(text) as SmartDLCYaml;
  }

  private async patches(version: string) {
    const patches: string[] = [];

    while (true) {
      const patch = patches.length + 1;
      const url = await this.patchUrl(version, patch);
      const response = await fetch(url, { method: "HEAD" });

      if (response.status === 404) return patches;

      if (!response.ok) {
        throw new Error(
          `SmartDLC responded with ${response.status} for patch ${patch} of ${version}`,
        );
      }

      patches.push(`${version}${PATCH_SEPARATOR}${patch}`);
    }
  }

  private async patchUrl(version: string, patch: number) {
    const { smartDlcDynamicContentConfigsUrls } = await this.servers.common();
    const [url] = smartDlcDynamicContentConfigsUrls;

    return `${url}/s${version}_${patch}.yaml`;
  }
}
