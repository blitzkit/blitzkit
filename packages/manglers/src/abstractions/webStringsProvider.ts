import type { Source } from "@blitzkit/protos";
import { MixedVFS } from "@blitzkit/vfs";
import { WEB_STRINGS_FOLDER } from "../config/wotbFiles";
import type { GameServers } from "../core/gameServers";
import { WebVFS } from "../core/webVFS";
import { ClientProvider } from "./clientProvider";

// Adds the strings on the web to every version of another provider. They're the
// same for all of them, since only today's are online
export class WebStringsProvider extends ClientProvider {
  constructor(
    private provider: ClientProvider,
    private servers: GameServers,
  ) {
    super();
  }

  async versions() {
    return await this.provider.versions();
  }

  async vfs(version: string) {
    const vfs = await this.provider.vfs(version);
    const { additionalLocalizationBaseUrl } = await this.servers.common();
    const strings = new WebVFS(
      WEB_STRINGS_FOLDER,
      additionalLocalizationBaseUrl,
    );

    return new MixedVFS([vfs, strings]);
  }

  override async assertUnchanged(version: string) {
    await this.provider.assertUnchanged(version);
  }

  override restore(version: string, source: Source) {
    this.provider.restore(version, source);
  }

  async source(version: string) {
    return await this.provider.source(version);
  }
}
