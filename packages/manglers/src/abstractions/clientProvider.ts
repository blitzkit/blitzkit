import type { Source } from "@blitzkit/protos";
import type { AbstractVFS } from "@blitzkit/vfs";

export abstract class ClientProvider {
  // Ordered from oldest to newest
  abstract versions(): Promise<string[]>;

  // The game files of a version, before `init` is called
  abstract vfs(version: string): Promise<AbstractVFS>;

  // What it takes to open a version again, even years later
  abstract source(version: string): Promise<Source>;
}
