import { XMLParser } from "fast-xml-parser";

export abstract class Mangler {
  private eigenVersion = 1;
  private cdn = "https://cdn.blitzkit.app";

  private textDecoder = new TextDecoder();
  private xmlParser = new XMLParser();

  protected abstract version: number;
  protected abstract game: string;

  protected abstract staticInputs(set: Set<string>): Promise<void>;
  protected abstract dynamicInputs(set: Set<string>): Promise<void>;
  protected abstract path(): Promise<string>;
  protected abstract output(): Promise<Uint8Array>;

  private isStaticInputCachePopulated = false;
  private staticInputCache = new Map<string, Uint8Array>();

  async mangle() {
    const manifest = await this.fetchPreviousManifest();
    const path = await this.path();

    if (path in manifest.map) {
      const eigen = await this.fetchEigen(path, manifest.map[path]);

      if (eigen.mangler_version !== this.version) {
      }

      const inputHash = this.inputHash();

      if (!eigen.inputs.has(inputHash)) {
      }

      return { case: MangleCase.Unchanged };
    }
  }

  // async mangle() {
  //   const inputs = new Set<string>();

  //   await this.staticInputs(inputs);
  //   await this.dynamicInputs(inputs);

  //   const paths = [...inputs].sort();

  //   const hashes = await Promise.all(
  //     paths.map(async (path) => {
  //       const bytes = await this.vfs.bytes(path);
  //       const seed = Bun.hash.xxHash64(path);

  //       this.cache.set(path, bytes);

  //       return Bun.hash.xxHash64(bytes, seed);
  //     }),
  //   );

  //   const output = await this.output();
  //   const unused = inputs.difference(this.used);

  //   if (unused.size > 0) {
  //     throw new Error(
  //       `${this.constructor.name} left ${unused.size} unused inputs behind`,
  //     );
  //   }

  //   const outputHash = Bun.hash.xxHash64(output);
  //   const outputHashHex = outputHash.toString(16).padStart(16, "0");

  //   let previousEigen: Eigen | undefined;
  //   const path = await this.path();
  //   const cdnPath = `${this.cdn}/${this.game}/blobs/${path}/${outputHashHex}.eigen`;
  //   const response = await fetch(cdnPath);

  //   switch (response.status) {
  //     case 200: {
  //       const buffer = await response.arrayBuffer();
  //       const bytes = new Uint8Array(buffer);
  //       previousEigen = Eigen.decode(bytes);

  //       break;
  //     }

  //     case 404: {
  //       break;
  //     }

  //     default: {
  //       throw new Error(
  //         `Unexpected CDN response status "${response.status}" for "${path}"`,
  //       );
  //     }
  //   }

  //   const inputHashes = new Set(
  //     previousEigen === undefined ? [] : previousEigen.inputs,
  //   );
  //   const packedInput = new BigUint64Array(hashes);
  //   const inputHash = Bun.hash.xxHash64(packedInput);

  //   inputHashes.add(inputHash);

  //   const eigen = {
  //     eigen_version: this.eigenVersion,
  //     mangler_version: this.version,
  //     inputs: [...inputHashes].sort(),
  //   } satisfies Eigen;

  //   return { output, eigen };
  // }

  async bytes(path: string) {
    if (!this.cache.has(path)) {
      throw new Error(
        `${this.constructor.name} tried to access an undeclared input "${path}"`,
      );
    }

    this.used.add(path);

    return this.cache.get(path);
  }
  async text(path: string) {
    const bytes = await this.bytes(path);
    return this.textDecoder.decode(bytes);
  }
  async xml<Type>(path: string) {
    const text = await this.text(path);
    return this.xmlParser.parse(text) as Type;
  }
}

export interface ManglerContext {
  xml<Type>(path: string): Promise<Type>;
}
