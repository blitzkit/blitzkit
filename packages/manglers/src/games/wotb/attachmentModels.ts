import { customEntityLists, readCustomizationParts } from "@blitzkit/core";
import {
  listPartModelFiles,
  readPartModel,
} from "@blitzkit/core/src/models/partModel";
import type { AbstractVFS } from "@blitzkit/vfs";
import { AssetMangler } from "../../abstractions/assetMangler";
import {
  isAttachment,
  readCamouflagesXml,
  readCamouflagesYaml,
} from "../../core/camouflageFiles";

// The parts of attachments, which every tank shares. Takes their paths without
// the extension
export class AttachmentModelsMangler extends AssetMangler<string> {
  name = "attachment-models";
  version = 1;

  protected async paths(vfs: AbstractVFS) {
    const xml = await readCamouflagesXml(vfs);
    const yaml = await readCamouflagesYaml(vfs);
    const partPaths = await readCustomizationParts(vfs);
    const items = new Set<string>();

    for (const key in xml.camouflages) {
      if (!isAttachment(xml.camouflages[key])) continue;
      if (!(key in yaml)) throw new Error(`Attachment ${key} has no visuals`);

      for (const entities of customEntityLists(yaml[key])) {
        for (const { item } of Object.values(entities)) items.add(item);
      }
    }

    return [...items]
      .filter((item) => partPaths.has(item))
      .map((item) => ({
        path: `attachments/${item}.glb`,
        props: partPaths.get(item)!,
      }));
  }

  protected async inputs(path: string, vfs: AbstractVFS) {
    const { read } = await listPartModelFiles(vfs, path);
    return read;
  }

  protected override async existenceInputs(path: string, vfs: AbstractVFS) {
    const { missing } = await listPartModelFiles(vfs, path);
    return missing;
  }

  protected async output(path: string, vfs: AbstractVFS) {
    return await readPartModel(vfs, path);
  }
}
