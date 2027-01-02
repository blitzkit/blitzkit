import type { Source } from "@blitzkit/protos";
import { ClientProvider } from "./clientProvider";

// When several providers have a version, the first one provides it
export class MixedProvider extends ClientProvider {
  private owners = new Map<string, ClientProvider>();

  constructor(private providers: ClientProvider[]) {
    super();
  }

  async versions() {
    const lists = await Promise.all(
      this.providers.map((provider) => provider.versions()),
    );

    this.providers.forEach((provider, index) => {
      for (const version of lists[index]) {
        if (!this.owners.has(version)) this.owners.set(version, provider);
      }
    });

    return [...this.owners.keys()].sort(Bun.semver.order);
  }

  async vfs(version: string) {
    const owner = await this.owner(version);
    return await owner.vfs(version);
  }

  override async assertUnchanged(version: string) {
    const owner = await this.owner(version);
    await owner.assertUnchanged(version);
  }

  override restore(version: string, source: Source) {
    for (const provider of this.providers) provider.restore(version, source);
  }

  async source(version: string) {
    const owner = await this.owner(version);
    return await owner.source(version);
  }

  private async owner(version: string) {
    if (!this.owners.has(version)) await this.versions();
    if (!this.owners.has(version)) throw new Error(`Nobody has ${version}`);

    return this.owners.get(version)!;
  }
}
