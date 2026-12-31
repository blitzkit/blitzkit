import { XMLParser } from "fast-xml-parser";

export abstract class Mangler {
  private textDecoder = new TextDecoder();
  private xmlParser = new XMLParser();

  protected abstract version: number;

  protected abstract inputs(): Promise<Set<string>>;
  protected abstract output(): Promise<Uint8Array>;

  private _inputs = new Set<string>();
  private _accessed = new Set<string>();
  async mangle() {
    this._inputs = await this.inputs();
  }

  async bytes(path: string) {
    if (!this._inputs.has(path)) {
      throw new Error(
        `${this.constructor.name} tried to access an undeclared input "${path}"`,
      );
    }

    this._accessed.add(path);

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
