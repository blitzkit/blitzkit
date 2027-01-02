import { SmartDLCVFS } from "@blitzkit/closed/src/dava/smartDLCVFS";
import type { SmartDLCYaml } from "@blitzkit/core";
import { MixedVFS } from "@blitzkit/vfs";
import { rangeRight } from "lodash-es";
import { parse as parseYaml } from "yaml";
import { ClientProvider } from "./clientProvider";

const PATCH_SEPARATOR = "-patch.";

// Adds the SmartDLC patches of every version of another provider
export class SmartDLCProvider extends ClientProvider {
  constructor(
    private provider: ClientProvider,
    private url: string,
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

    // Every patch builds on the ones before it, so the newest comes first
    const patches = rangeRight(1, Number(patch) + 1);
    const patchVFSes = await Promise.all(
      patches.map((patch) => this.patchVFS(base, patch)),
    );

    return new MixedVFS([...patchVFSes, baseVFS]);
  }

  override async assertUnchanged(version: string) {
    const [base] = version.split(PATCH_SEPARATOR);
    await this.provider.assertUnchanged(base);
  }

  // The version's name already says which patches go on top of the base
  async source(version: string) {
    const [base] = version.split(PATCH_SEPARATOR);
    return await this.provider.source(base);
  }

  // TODO: merge dynamicContentLocalizationsDir into Data/Strings
  // TODO: pick the pack by the textures of the base client, iOS ones aren't dx11
  private async patchVFS(version: string, patch: number) {
    const response = await fetch(this.patchUrl(version, patch));

    if (!response.ok) {
      throw new Error(
        `SmartDLC responded with ${response.status} for patch ${patch} of ${version}`,
      );
    }

    const text = await response.text();
    const yaml = parseYaml(text) as SmartDLCYaml;

    return new SmartDLCVFS(`${this.url}/${yaml.dx11}`);
  }

  private async patches(version: string) {
    const patches: string[] = [];

    while (true) {
      const patch = patches.length + 1;
      const response = await fetch(this.patchUrl(version, patch), {
        method: "HEAD",
      });

      if (response.status === 404) return patches;

      if (!response.ok) {
        throw new Error(
          `SmartDLC responded with ${response.status} for patch ${patch} of ${version}`,
        );
      }

      patches.push(`${version}${PATCH_SEPARATOR}${patch}`);
    }
  }

  private patchUrl(version: string, patch: number) {
    return `${this.url}/s${version}_${patch}.yaml`;
  }
}
