import type SteamUser from "steam-user";
import { AbstractVFS } from "./abstract";

interface SteamManifestFile {
  chunks: {
    sha: string;
    crc: number;
    offset: string;
    cb_original: number;
    cb_compressed: number;
  }[];
  filename: string;
  size: string;
  flags: number;
  sha_filename: string;
  sha_content: string;
  linktarget: unknown;
}

interface SteamManifest {
  files: SteamManifestFile[];
  depot_id: number;
  gid_manifest: string;
  creation_time: number;
  filenames_encrypted: boolean;
  cb_disk_original: string;
  cb_disk_compressed: string;
  unique_chunks: number;
  crc_encrypted: number;
  crc_clear: number;
}

export class SteamVFS extends AbstractVFS {
  private steam?: SteamUser;
  private manifest: Map<string, SteamManifestFile> = new Map();

  constructor(
    private username: string,
    private password: string,
    private app: number,
    private depot: number,
    // null for the current one, until `init` looks it up
    public manifestId: string | null = null,
  ) {
    super();
  }

  async _init() {
    const steamUser = await import("steam-user");

    this.steam = new steamUser.default({
      protocol: steamUser.EConnectionProtocol.WebSocket,
    });
    this.steam.logOn({
      accountName: this.username,
      password: this.password,
    });

    await new Promise((resolve) => this.steam!.once("loggedOn", resolve));

    const productInfo = await this.steam.getProductInfo([this.app], []);
    const appinfo = productInfo.apps[this.app]
      .appinfo as SteamUser.AppInfoContentGame;
    this.manifestId ??= appinfo.depots![`${this.depot}`].manifests!.public.gid;
    const manifest: SteamManifest = await new Promise((resolve, reject) => {
      // @ts-expect-error
      this.steam.getManifest(
        this.app,
        this.depot,
        this.manifestId,
        "public",
        // @ts-expect-error
        (error, response) => {
          if (error === null) resolve(response);
          else reject(error);
        },
      );
    });

    for (const file of manifest.files) {
      const path = file.filename.replaceAll("\\", "/");
      this.manifest.set(path, file);
    }

    return this;
  }

  async has(path: string) {
    return this.manifest.has(path);
  }

  async raw(path: string) {
    const fileManifest = this.manifest.get(path)!;
    const downloaded: { type: "complete"; file: Buffer } =
      // @ts-expect-error
      await this.steam.downloadFile(this.app, this.depot, fileManifest);

    return new Uint8Array(downloaded.file);
  }

  async _dir(path: string) {
    const parentSegments = path.split("/").length;
    const children = new Set<string>();

    for (const child of this.manifest.keys()) {
      if (!child.startsWith(path) || child === path) continue;

      const childSegments = child.split("/");
      const nextSegment = childSegments[parentSegments];

      children.add(nextSegment);
    }

    return Array.from(children);
  }

  dispose() {
    this.steam!.logOff();
  }
}
