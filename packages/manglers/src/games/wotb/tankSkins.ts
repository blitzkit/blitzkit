import { readCustomizationParts } from "@blitzkit/core";
import { resolveCustomParts } from "@blitzkit/core/src/models/customPart";
import {
  listSkinModelFiles,
  readSkinModel,
  type Skin,
} from "@blitzkit/core/src/models/skinModel";
import type { AbstractVFS } from "@blitzkit/vfs";
import { AssetMangler, type AssetPath } from "../../abstractions/assetMangler";
import {
  camouflagePreset,
  camouflageTank,
  changesModel,
  isAttachment,
  readCamouflagesXml,
  readCamouflagesYaml,
} from "../../core/camouflageFiles";
import { readTankIds } from "../../core/nations";

export class TankSkinsMangler extends AssetMangler<Skin> {
  name = "tank-skins";
  version = 1;

  protected async paths(vfs: AbstractVFS) {
    const xml = await readCamouflagesXml(vfs);
    const yaml = await readCamouflagesYaml(vfs);
    const tankIds = await readTankIds(vfs);
    const partPaths = await readCustomizationParts(vfs);
    const paths: AssetPath<Skin>[] = [];

    for (const key in xml.camouflages) {
      const camouflage = xml.camouflages[key];
      const vehicle = camouflageTank(camouflage);

      if (!(key in yaml) || isAttachment(camouflage)) continue;
      if (vehicle === null || !tankIds.has(vehicle)) continue;
      if (!(await changesModel(vfs, yaml[key], vehicle, partPaths))) continue;

      const preset = camouflagePreset(yaml[key], vehicle);
      const parts = resolveCustomParts(yaml[key], vehicle, partPaths);

      paths.push({
        path: `tanks/${tankIds.get(vehicle)!}/models/skins/${camouflage.id}.glb`,
        props: { vehicle, preset, parts },
      });
    }

    return paths;
  }

  protected async inputs(skin: Skin, vfs: AbstractVFS) {
    const { read } = await listSkinModelFiles(vfs, skin);
    return read;
  }

  protected override async existenceInputs(skin: Skin, vfs: AbstractVFS) {
    const { missing } = await listSkinModelFiles(vfs, skin);
    return missing;
  }

  protected async output(skin: Skin, vfs: AbstractVFS) {
    return await readSkinModel(vfs, skin);
  }
}
