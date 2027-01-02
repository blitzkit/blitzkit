import { uniq } from "lodash-es";
import { ClientProvider } from "./clientProvider";

interface ArchiveMetadata {
  files: { name: string }[];
}

const VERSION_PATTERN = /_(\d+\.\d+\.\d+)[._]/;

// Clients preserved in an archive.org item, one file per version
export class ArchiveProvider extends ClientProvider {
  constructor(
    private item: string,
    private extension: string,
  ) {
    super();
  }

  async versions() {
    const response = await fetch(`https://archive.org/metadata/${this.item}`);
    const metadata = (await response.json()) as ArchiveMetadata;
    const versions = metadata.files
      .filter((file) => file.name.endsWith(this.extension))
      .map((file) => file.name.match(VERSION_PATTERN)![1]);

    return uniq(versions).sort(Bun.semver.order);
  }

  async vfs(version: string): Promise<never> {
    // TODO: port opening archives with ZipVFS
    throw new Error(`Can't open ${version} from ${this.item} yet`);
  }
}
