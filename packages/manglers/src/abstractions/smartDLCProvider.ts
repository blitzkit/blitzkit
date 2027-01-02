import { ClientProvider } from "./clientProvider";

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

  private async patches(version: string) {
    const patches: string[] = [];

    while (true) {
      const patch = patches.length + 1;
      const response = await fetch(`${this.url}/s${version}_${patch}.yaml`, {
        method: "HEAD",
      });

      if (response.status === 404) return patches;

      if (!response.ok) {
        throw new Error(
          `SmartDLC responded with ${response.status} for patch ${patch} of ${version}`,
        );
      }

      patches.push(`${version}-patch.${patch}`);
    }
  }
}
