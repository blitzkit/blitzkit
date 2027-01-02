import { AbstractVFS } from "@blitzkit/vfs";

// Serves a folder from a URL, so manglers can list files on the web as inputs
export class WebVFS extends AbstractVFS {
  private prefix: string;

  constructor(
    folder: string,
    private url: string,
  ) {
    super();

    this.prefix = `${folder}/`;
  }

  async _init() {
    return this;
  }

  // Only by folder: files from the web are always known beforehand, and a
  // missing one has to fail instead of being left out
  async has(path: string) {
    return path.startsWith(this.prefix) && !path.endsWith(".dvpl");
  }

  async raw(path: string) {
    const url = `${this.url}/${path.slice(this.prefix.length)}`;
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`${url} responded with ${response.status}`);
    }

    return await response.bytes();
  }

  async _dir() {
    return [];
  }

  dispose() {}
}
