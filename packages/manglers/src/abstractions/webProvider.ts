import { MixedVFS } from "@blitzkit/vfs";
import { WebVFS } from "../core/webVFS";
import { ClientProvider } from "./clientProvider";

// Adds a folder from the web to every version of another provider. It's the same
// for all of them, since only today's files are online
export class WebProvider extends ClientProvider {
  constructor(
    private provider: ClientProvider,
    private folder: string,
    private url: string,
  ) {
    super();
  }

  async versions() {
    return await this.provider.versions();
  }

  async vfs(version: string) {
    const vfs = await this.provider.vfs(version);
    return new MixedVFS([vfs, new WebVFS(this.folder, this.url)]);
  }

  override async assertUnchanged(version: string) {
    await this.provider.assertUnchanged(version);
  }

  async source(version: string) {
    return await this.provider.source(version);
  }
}
