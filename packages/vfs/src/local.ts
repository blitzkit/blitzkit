import type { readdir } from "node:fs/promises";
import { AbstractVFS } from "./abstract";

export class LocalVFS extends AbstractVFS {
  protected readdir?: typeof readdir;

  constructor(
    private base: string,
    private optional = false,
  ) {
    super();
  }

  async _init() {
    const path = await import("node:path/posix");
    const fs = await import("node:fs/promises");
    const { statSync } = await import("node:fs");
    const stats = statSync(this.base, { throwIfNoEntry: false });

    this.normalizePath = path.normalize;
    this.readdir = fs.readdir;

    if (!this.optional && !stats?.isDirectory()) {
      throw new Error(`VFS base directory not found: ${this.base}`);
    }

    return this;
  }

  async has(path: string) {
    const file = Bun.file(`${this.base}/${path}`);

    return await file.exists();
  }

  async raw(path: string) {
    const file = Bun.file(`${this.base}/${path}`);
    const buffer = await file.arrayBuffer();
    const array = new Uint8Array(buffer);

    return array;
  }

  async _dir(path: string) {
    try {
      return await this.readdir!(`${this.base}/${path}`);
    } catch (_) {
      return [];
    }
  }

  dispose() {}
}
