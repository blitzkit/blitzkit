export abstract class AssetMangler {
  protected abstract name: string;
  protected abstract version: number;

  async mangle() {
    // TODO: fingerprint the inputs, skip what is already cooked, return the rest
    throw new Error(`${this.constructor.name} can't mangle yet`);
  }
}
