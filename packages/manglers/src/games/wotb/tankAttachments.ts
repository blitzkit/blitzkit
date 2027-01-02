import {
  camouflageVehicleFilterEntries,
  listTankKeys,
  matchesVehicleFilter,
  readCustomizationParts,
  readTankList,
  toUniqueId,
} from "@blitzkit/core";
import {
  type Attachment,
  listAttachmentSlotFiles,
  readAttachmentSlots,
} from "@blitzkit/core/src/models/attachmentSlots";
import { resolveCustomParts } from "@blitzkit/core/src/models/customPart";
import type { AbstractVFS } from "@blitzkit/vfs";
import { sortBy } from "lodash-es";
import { AssetMangler, type AssetPath } from "../../abstractions/assetMangler";
import {
  isAttachment,
  readCamouflagesXml,
  readCamouflagesYaml,
} from "../../core/camouflageFiles";
import { readNations } from "../../core/nations";

interface TankAttachmentsProps {
  // `nation:tankKey`
  vehicle: string;
  attachments: Attachment[];
}

// Where each tank wears the attachments it can take
export class TankAttachmentsMangler extends AssetMangler<TankAttachmentsProps> {
  name = "tank-attachments";
  version = 1;

  protected async paths(vfs: AbstractVFS) {
    const nations = await readNations(vfs);
    const attachments = await this.attachments(vfs);
    const partPaths = await readCustomizationParts(vfs);
    const paths: AssetPath<TankAttachmentsProps>[] = [];

    for (const nation of nations) {
      const tanks = await readTankList(vfs, nation);

      for (const tankKey of listTankKeys(tanks)) {
        const { id, level, tags } = tanks[tankKey];
        const tank = {
          nation,
          dev_name: tankKey,
          tags: tags.split(" "),
          tier: level,
        };
        const vehicle = `${nation}:${tankKey}`;
        const worn = attachments
          .filter(({ filter }) => matchesVehicleFilter(filter, tank))
          .map(({ id, entry }) => ({
            id,
            parts: resolveCustomParts(entry, vehicle, partPaths),
          }));

        if (worn.length === 0) continue;

        paths.push({
          path: `tanks/${toUniqueId(nation, id)}/models/attachments.glb`,
          props: { vehicle, attachments: worn },
        });
      }
    }

    return paths;
  }

  protected async inputs({ vehicle }: TankAttachmentsProps, vfs: AbstractVFS) {
    return await listAttachmentSlotFiles(vfs, vehicle);
  }

  protected async output(
    { vehicle, attachments }: TankAttachmentsProps,
    vfs: AbstractVFS,
  ) {
    return await readAttachmentSlots(vfs, vehicle, attachments);
  }

  private async attachments(vfs: AbstractVFS) {
    const xml = await readCamouflagesXml(vfs);
    const yaml = await readCamouflagesYaml(vfs);
    const attachments = Object.entries(xml.camouflages)
      .filter(([, camouflage]) => isAttachment(camouflage))
      .map(([key, { id, vehicleFilter }]) => {
        if (!(key in yaml)) throw new Error(`Attachment ${key} has no visuals`);

        const filter = {
          include: camouflageVehicleFilterEntries(vehicleFilter.include),
          exclude: camouflageVehicleFilterEntries(vehicleFilter.exclude),
        };

        return { id, filter, entry: yaml[key] };
      });

    return sortBy(attachments, ({ id }) => id);
  }
}
