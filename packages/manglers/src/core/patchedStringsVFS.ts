import type { BlitzStrings } from "@blitzkit/core";
import type { AbstractVFS } from "@blitzkit/vfs";
import { basename } from "node:path/posix";
import { STRINGS_FOLDER } from "../config/wotbFiles";
import { BunVFS } from "./bunVFS";

// The client's strings with those of its SmartDLC patches on top, which come as
// loose files instead of in the packs
export class PatchedStringsVFS extends BunVFS {
  constructor(
    private client: AbstractVFS,
    // The strings folder of every patch, from oldest to newest
    private urls: string[],
  ) {
    super();
  }

  async _init() {
    return this;
  }

  async has(path: string) {
    return path.startsWith(`${STRINGS_FOLDER}/`) && path.endsWith(".yaml");
  }

  async raw(path: string) {
    const text = await this.client.text(path);
    const shipped = Bun.YAML.parse(text) as BlitzStrings;
    const patches = await Promise.all(
      this.urls.map((url) => this.patch(`${url}/${basename(path)}`)),
    );
    const strings = Object.assign(shipped, ...patches) as BlitzStrings;
    // JSON is also valid YAML
    const json = JSON.stringify(strings);

    return new TextEncoder().encode(json);
  }

  async _dir() {
    return [];
  }

  dispose() {}

  private async patch(url: string) {
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`${url} responded with ${response.status}`);
    }

    const text = await response.text();

    return Bun.YAML.parse(text) as BlitzStrings;
  }
}
