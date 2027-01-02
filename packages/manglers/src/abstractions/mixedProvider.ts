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
    if (!this.owners.has(version)) await this.versions();
    if (!this.owners.has(version)) throw new Error(`Nobody has ${version}`);

    return await this.owners.get(version)!.vfs(version);
  }
}
