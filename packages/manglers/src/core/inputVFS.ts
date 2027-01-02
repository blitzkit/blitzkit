import { AbstractVFS } from "@blitzkit/vfs";
import { toHex } from "./toHex";

// The only files the output of a mangler may be made from
export class InputVFS extends AbstractVFS {
  private files = new Map<string, Uint8Array<ArrayBuffer>>();
  private used = new Set<string>();

  constructor(
    private vfs: AbstractVFS,
    private inputs: Set<string>,
  ) {
    super();
  }

  async _init() {
    await Promise.all(
      [...this.inputs].map(async (path) => {
        const bytes = await this.vfs.file(path);
        this.files.set(path, bytes);
      }),
    );

    return this;
  }

  // Covers the mangler's version, and the path and content of every input
  fingerprint(version: number) {
    const lines = [...this.files]
      .map(([path, bytes]) => `${path}\0${toHex(Bun.hash.xxHash64(bytes))}`)
      .sort();

    return Bun.hash.xxHash64([version, ...lines].join("\n"));
  }

  unused() {
    return this.inputs.difference(this.used);
  }

  async has(path: string) {
    if (!this.files.has(path)) {
      throw new Error(`"${path}" was opened but isn't listed as an input`);
    }

    return true;
  }

  async raw(path: string) {
    this.used.add(path);

    return this.files.get(path)!;
  }

  async _dir(path: string): Promise<never> {
    throw new Error(`"${path}" can only be listed while collecting inputs`);
  }

  dispose() {}
}
