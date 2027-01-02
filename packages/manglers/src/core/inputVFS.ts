import type { AbstractVFS } from "@blitzkit/vfs";
import { chunk } from "lodash-es";
import { INPUT_BATCH } from "../config/inputs";
import { BunVFS } from "./bunVFS";
import { toHex } from "./toHex";

// The only files the output of a mangler may be made from
export class InputVFS extends BunVFS {
  private files = new Map<string, Uint8Array<ArrayBuffer>>();
  private existing = new Map<string, boolean>();
  private used = new Set<string>();

  constructor(
    private vfs: AbstractVFS,
    private inputs: Set<string>,
    private existenceInputs: Set<string>,
  ) {
    super();
  }

  async _init() {
    for (const paths of chunk([...this.inputs], INPUT_BATCH)) {
      await Promise.all(
        paths.map(async (path) => {
          const bytes = await this.vfs.file(path);
          this.files.set(this.normalized(path), bytes);
        }),
      );
    }

    for (const path of this.existenceInputs) {
      const resolved = await this.vfs.resolve(path);
      this.existing.set(this.normalized(path), resolved !== null);
    }

    return this;
  }

  // Covers the mangler's version and props, the path and content of every input,
  // and which existence inputs exist
  fingerprint(version: number, props: unknown) {
    const files = [...this.files].map(
      ([path, bytes]) => `${path}\0${toHex(Bun.hash.xxHash64(bytes))}`,
    );
    const existences = [...this.existing].map(
      ([path, exists]) => `${path}\0${exists}`,
    );
    const lines = [...files, ...existences].sort();

    return Bun.hash.xxHash64(
      [version, JSON.stringify(props), ...lines].join("\n"),
    );
  }

  unused() {
    const listed = new Set([...this.files.keys(), ...this.existing.keys()]);
    return listed.difference(this.used);
  }

  async has(path: string) {
    if (this.files.has(path)) return true;

    // Resolving a missing file asks for its compressed name next
    const uncompressed = path.replace(/\.dvpl$/, "");

    if (!this.existing.has(uncompressed)) {
      throw new Error(`"${path}" was opened but isn't listed as an input`);
    }

    this.used.add(uncompressed);

    return path === uncompressed && this.existing.get(path)!;
  }

  async raw(path: string) {
    if (!this.files.has(path)) {
      throw new Error(`"${path}" was read but only its existence is an input`);
    }

    this.used.add(path);

    return this.files.get(path)!;
  }

  async _dir(path: string): Promise<never> {
    throw new Error(`"${path}" can only be listed while collecting inputs`);
  }

  dispose() {}
}
