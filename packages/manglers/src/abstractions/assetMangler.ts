import type { AbstractVFS } from "@blitzkit/vfs";
import { InputVFS } from "../core/inputVFS";
import { toHex } from "../core/toHex";

export interface AssetPath<Props> {
  // The path of the file in the manifest
  path: string;
  // Tells the mangler which file it's making, such as a tank's ID
  props: Props;
}

export interface MangledAsset {
  path: string;
  fingerprint: bigint;
  digest: bigint;
  bytes: Uint8Array;
}

export abstract class AssetMangler<Props> {
  // Identifies the mangler in cook records, so it must be unique and never change
  protected abstract name: string;

  // Goes up by hand whenever the output or the inputs could change
  protected abstract version: number;

  // Every file this mangler makes for a version of the game
  protected abstract paths(vfs: AbstractVFS): Promise<AssetPath<Props>[]>;

  // The game files that the output needs
  protected abstract inputs(
    props: Props,
    vfs: AbstractVFS,
  ): Promise<Set<string>>;

  // Files the output only checks for, without reading them
  protected async existenceInputs(
    _props: Props,
    _vfs: AbstractVFS,
  ): Promise<Set<string>> {
    return new Set();
  }

  // May only depend on the inputs and which file it is, or the fingerprint
  // misses it
  protected abstract output(props: Props, vfs: InputVFS): Promise<Uint8Array>;

  async mangle(vfs: AbstractVFS) {
    const paths = await this.paths(vfs);
    const mangled: MangledAsset[] = [];

    for (const { path, props } of paths) {
      const inputs = await this.inputs(props, vfs);
      const existenceInputs = await this.existenceInputs(props, vfs);
      const inputVFS = new InputVFS(vfs, inputs, existenceInputs);

      await inputVFS.init();

      const fingerprint = inputVFS.fingerprint(this.version);

      // TODO: stop here if a cook record has the fingerprint for this path

      const bytes = await this.output(props, inputVFS);
      const unused = inputVFS.unused();

      if (unused.size > 0) {
        throw new Error(
          `${this.name} never opened these inputs of ${path}: ${[...unused].join(", ")}`,
        );
      }

      const digest = Bun.hash.xxHash64(bytes);

      mangled.push({ path, fingerprint, digest, bytes });
      console.log(
        `${path}: fingerprint ${toHex(fingerprint)}, digest ${toHex(digest)}, ${bytes.length} bytes`,
      );
    }

    return mangled;
  }
}
