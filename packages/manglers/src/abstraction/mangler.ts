import { Eigen } from "@blitzkit/protos";
import { XMLParser } from "fast-xml-parser";

export abstract class Mangler {
  private eigenVersion = 1;
  private cdn = "https://cdn.blitzkit.app";

  private textDecoder = new TextDecoder();
  private xmlParser = new XMLParser();

  protected abstract version: number;
  protected abstract game: string;
  protected abstract path: string;

  private _inputs = new Set<string>();
  protected abstract inputs(): Promise<Set<string>>;
  protected abstract output(): Promise<Uint8Array>;

  private cache = new Map<string, Uint8Array>();
  private used = new Set<string>();

  async mangle() {
    this._inputs = await this.inputs();
    const paths = [...this._inputs].sort();

    const hashes = await Promise.all(
      paths.map(async (path) => {
        const bytes = await this.vfs.bytes(path);
        const seed = Bun.hash.xxHash64(path);

        this.cache.set(path, bytes);

        return Bun.hash.xxHash64(bytes, seed);
      }),
    );

    const output = await this.output();
    const unused = this._inputs.difference(this.used);

    if (unused.size > 0) {
      throw new Error(
        `${this.constructor.name} left ${unused.size} unused inputs behind`,
      );
    }

    const outputHash = Bun.hash.xxHash64(output);
    const outputHashHex = outputHash.toString(16).padStart(16, "0");

    let previousEigen: Eigen | undefined;
    const path = `${this.cdn}/${this.game}/blobs/${this.path}/${outputHashHex}.eigen`;
    const response = await fetch(path);

    switch (response.status) {
      case 200: {
        const buffer = await response.arrayBuffer();
        const bytes = new Uint8Array(buffer);
        previousEigen = Eigen.decode(bytes);

        break;
      }

      case 404: {
        break;
      }

      default: {
        throw new Error(
          `Unexpected CDN response status "${response.status}" for "${path}"`,
        );
      }
    }

    const inputs = new Set(
      previousEigen === undefined ? [] : previousEigen.inputs,
    );
    const packedInput = new BigUint64Array(hashes);
    const inputHash = Bun.hash.xxHash64(packedInput);

    inputs.add(inputHash);

    const eigen = {
      eigen_version: this.eigenVersion,
      mangler_version: this.version,
      inputs: [...inputs].sort(),
    } satisfies Eigen;

    return { output, eigen };
  }

  async bytes(path: string) {
    if (!this._inputs.has(path)) {
      throw new Error(
        `${this.constructor.name} tried to access an undeclared input "${path}"`,
      );
    }

    this.used.add(path);

    return await this.vfs.bytes(path);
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
