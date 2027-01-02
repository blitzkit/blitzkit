import type { AbstractVFS } from "@blitzkit/vfs";
import { DdsReadStream, PvrReadStream } from "../streams";

// A texture is either of these, and the first one wins
export function texturePaths(path: string) {
  const dds = path.replace(".tex", ".dx11.dds");
  const pvr = dds.replace(".dds", ".pvr");

  return { dds, pvr };
}

export async function readTexture(vfs: AbstractVFS, path: string) {
  const { dds, pvr } = texturePaths(path);

  if ((await vfs.resolve(dds)) !== null) {
    const file = await vfs.file(dds);
    return await new DdsReadStream(file.buffer as ArrayBuffer).dds();
  }

  const file = await vfs.file(pvr);

  return new PvrReadStream(file.buffer as ArrayBuffer).pvr();
}
