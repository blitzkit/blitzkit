import {
  camouflageFashionNode,
  camouflageOverrides,
  type CamouflageTexture,
  listCamouflageTextures,
} from "@blitzkit/core";
import {
  listCamouflageTextureFiles,
  readCamouflageTexture,
} from "@blitzkit/core/src/models/camouflageTexture";
import type { AbstractVFS } from "@blitzkit/vfs";
import { AssetMangler } from "../../abstractions/assetMangler";
import {
  readCamouflagesXml,
  readCamouflagesYaml,
} from "../../core/camouflageFiles";

export class CamouflageTexturesMangler extends AssetMangler<CamouflageTexture> {
  name = "camouflage-textures";
  version = 1;

  protected async paths(vfs: AbstractVFS) {
    const xml = await readCamouflagesXml(vfs);
    const yaml = await readCamouflagesYaml(vfs);
    const camouflages = Object.keys(xml.camouflages)
      .filter((key) => key in yaml)
      .map((key) => ({
        fashion: camouflageFashionNode(yaml[key]),
        overrides: camouflageOverrides(yaml[key]),
      }));

    return listCamouflageTextures(camouflages).map((texture) => ({
      path: `camouflages/${texture.map}/${texture.path}.webp`,
      props: texture,
    }));
  }

  protected async inputs(texture: CamouflageTexture, vfs: AbstractVFS) {
    const { read } = await listCamouflageTextureFiles(vfs, texture);
    return read;
  }

  protected override async existenceInputs(
    texture: CamouflageTexture,
    vfs: AbstractVFS,
  ) {
    const { missing } = await listCamouflageTextureFiles(vfs, texture);
    return missing;
  }

  protected async output(texture: CamouflageTexture, vfs: AbstractVFS) {
    return await readCamouflageTexture(vfs, texture);
  }
}
