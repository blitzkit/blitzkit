import type { AbstractVFS } from "@blitzkit/vfs";
import { chunk } from "lodash-es";
import { ASSET_BATCH } from "../config/inputs";
import type { CookedFiles } from "../core/cookedFiles";
import { InputVFS } from "../core/inputVFS";
import { toHex } from "../core/toHex";

export interface AssetPath<Props> {
  // The path of the file in the manifest
  path: string;
  // Tells the mangler which file it's making, such as a tank's ID. Part of the
  // fingerprint, so it has to survive being turned into JSON
  props: Props;
}

// What's left of a file once it's uploaded
export interface CookedAsset {
  path: string;
  fingerprint: bigint;
  digest: bigint;
}

export interface MangledAsset extends CookedAsset {
  // null if it was already made from the same inputs
  bytes: Uint8Array | null;
}

export abstract class AssetMangler<Props> {
  // Identifies the mangler in cook records, so it must be unique and never change
  abstract name: string;

  // Goes up by hand whenever the output or the inputs could change
  abstract version: number;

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

  // May only depend on the inputs and the props, or the fingerprint misses it
  protected abstract output(props: Props, vfs: InputVFS): Promise<Uint8Array>;

  // Hands files over in batches, since all of them may not fit in memory
  async *mangle(vfs: AbstractVFS, cooked: CookedFiles) {
    const paths = await this.paths(vfs);

    for (const batch of chunk(paths, ASSET_BATCH)) {
      yield await Promise.all(
        batch.map((asset) => this.mangleAsset(asset, vfs, cooked)),
      );
    }
  }

  private async mangleAsset(
    { path, props }: AssetPath<Props>,
    vfs: AbstractVFS,
    cooked: CookedFiles,
  ) {
    const inputs = await this.inputs(props, vfs);
    const existenceInputs = await this.existenceInputs(props, vfs);

    const inputVFS = new InputVFS(vfs, inputs, existenceInputs);

    await inputVFS.init();

    const fingerprint = inputVFS.fingerprint(this.version, props);

    const cookedDigest = cooked.find(this.name, path, fingerprint);

    if (cookedDigest !== null) {
      return {
        path,
        fingerprint,
        digest: cookedDigest,
        bytes: null,
      } satisfies MangledAsset;
    }

    const bytes = await this.output(props, inputVFS);
    const unused = inputVFS.unused();

    if (unused.size > 0) {
      throw new Error(
        `${this.name} never opened these inputs of ${path}: ${[...unused].join(", ")}`,
      );
    }

    const digest = Bun.hash.xxHash64(bytes);

    console.log(
      `${path}: fingerprint ${toHex(fingerprint)}, digest ${toHex(digest)}, ${bytes.length} bytes`,
    );

    return { path, fingerprint, digest, bytes } satisfies MangledAsset;
  }
}
