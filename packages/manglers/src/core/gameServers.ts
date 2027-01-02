import type { RegionsPublishYaml } from "@blitzkit/core";
import type { ClientProvider } from "../abstractions/clientProvider";
import { REGIONS_PUBLISH_PATH } from "../config/wotbFiles";

// The servers in the newest client's files. They serve older versions too, whose
// own servers may be gone by now
export class GameServers {
  private loading: Promise<RegionsPublishYaml> | null = null;

  constructor(private client: ClientProvider) {}

  async common() {
    if (this.loading === null) this.loading = this.load();

    const regions = await this.loading;

    return regions.Common;
  }

  private async load() {
    const versions = await this.client.versions();
    const vfs = await this.client.vfs(versions.at(-1)!);
    await vfs.init();

    const regions = await vfs.yaml<RegionsPublishYaml>(REGIONS_PUBLISH_PATH);

    vfs.dispose();

    return regions;
  }
}
