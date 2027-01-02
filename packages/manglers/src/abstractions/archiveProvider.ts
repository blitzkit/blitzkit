import type { Source } from "@blitzkit/protos";
import { ClientProvider } from "./clientProvider";

interface ArchiveMetadata {
  files: { name: string }[];
}

const VERSION_PATTERN = /_(\d+\.\d+\.\d+)[._]/;

// Clients preserved in an archive.org item, one file per version
export class ArchiveProvider extends ClientProvider {
  // File names by version
  private files = new Map<string, string>();

  constructor(
    private item: string,
    private extension: string,
  ) {
    super();
  }

  async versions() {
    const response = await fetch(`https://archive.org/metadata/${this.item}`);
    const metadata = (await response.json()) as ArchiveMetadata;

    for (const { name } of metadata.files) {
      if (!name.endsWith(this.extension)) continue;

      const version = name.match(VERSION_PATTERN)![1];

      if (!this.files.has(version)) this.files.set(version, name);
    }

    return [...this.files.keys()].sort(Bun.semver.order);
  }

  async vfs(version: string): Promise<never> {
    // TODO: port opening archives with ZipVFS
    throw new Error(`Can't open ${version} from ${this.item} yet`);
  }

  async source(version: string) {
    if (!this.files.has(version)) await this.versions();

    if (!this.files.has(version)) {
      throw new Error(`${this.item} has no ${version}`);
    }

    return {
      source: {
        $case: "archive",
        value: { item: this.item, file: this.files.get(version)! },
      },
    } satisfies Source;
  }
}
