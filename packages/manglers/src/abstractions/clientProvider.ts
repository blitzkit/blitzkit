import type { Source } from "@blitzkit/protos";
import type { AbstractVFS } from "@blitzkit/vfs";

export abstract class ClientProvider {
  // Ordered from oldest to newest
  abstract versions(): Promise<string[]>;

  // The game files of a version, before `init` is called
  abstract vfs(version: string): Promise<AbstractVFS>;

  // Throws if the files of an opened version could have changed since
  async assertUnchanged(_version: string) {}

  // Takes a source that an earlier run saved. Call it before anything else, or
  // versions are missing
  restore(_version: string, _source: Source) {}

  // What it takes to open a version again, even years later
  abstract source(version: string): Promise<Source>;
}
