import type { AbstractVFS } from "@blitzkit/vfs";
import { LRUCache } from "lru-cache";
import { INPUT_CACHE_SIZE } from "../config/inputs";
import { BunVFS } from "./bunVFS";

// Loads files that several manglers need only once, until they get too big to
// keep
export class CachedVFS extends BunVFS {
  private cache: LRUCache<string, Uint8Array<ArrayBuffer>>;

  constructor(private vfs: AbstractVFS) {
    super();

    this.cache = new LRUCache({
      maxSize: INPUT_CACHE_SIZE,
      // Sizes must be positive, even for empty files
      sizeCalculation: (bytes) => bytes.length + 1,
      fetchMethod: (path) => this.vfs.raw(path),
    });
  }

  async _init() {
    await this.vfs.init();

    return this;
  }

  async has(path: string) {
    return await this.vfs.has(path);
  }

  async raw(path: string) {
    const bytes = await this.cache.fetch(path);
    return bytes!;
  }

  async _dir(path: string) {
    return await this.vfs.dir(path);
  }

  dispose() {
    this.cache.clear();
    this.vfs.dispose();
  }
}
