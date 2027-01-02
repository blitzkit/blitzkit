import { AbstractVFS } from "@blitzkit/vfs";

export abstract class BunVFS extends AbstractVFS {
  // Over 100 times faster than the parser it replaces, which has to work in
  // browsers
  override async yaml<Type>(path: string) {
    const text = await this.text(path);
    return Bun.YAML.parse(text) as Type;
  }
}
