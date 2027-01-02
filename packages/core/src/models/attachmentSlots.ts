import type { AbstractVFS } from "@blitzkit/vfs";
import { Document, NodeIO, type Node } from "@gltf-transform/core";
import { tankParametersPath } from "../blitz/skinPresets";
import type { CustomPart } from "./customPart";
import { ModelFiles } from "./modelFiles";
import {
  sc2ToGltfQuaternion,
  sc2ToGltfScale,
  sc2ToGltfVector,
} from "./sc2Axes";
import { switcherStates } from "./switcherStates";
import { readTankModelBasePath } from "./tankModel";
import { tankSlots } from "./tankSlots";

export interface Attachment {
  id: number;
  parts: CustomPart[];
}

/**
 * Where a tank wears each attachment its filter takes: a scene per attachment
 * of empty slot nodes, each naming the part that goes in it, under the tank
 * nodes they hang off. The parts are models of their own that every tank
 * shares, which keeps thousands of tank and attachment pairs small.
 */
export async function readAttachmentSlots(
  vfs: AbstractVFS,
  vehicle: string,
  attachments: Attachment[],
) {
  const files = new ModelFiles(vfs);
  const path = await readTankModelBasePath(vfs, vehicle);
  const sc2 = await files.addSc2(path);
  const slots = tankSlots(sc2);
  const baseline = switcherStates(sc2, undefined, new Map());
  const document = new Document();

  for (const attachment of attachments) {
    const scene = document.createScene();
    const items = new Map<string, string[]>();
    const targets = new Map<string, Node>();

    for (const part of attachment.parts) {
      if (!slots.has(part.slot)) continue;

      const slot = slots.get(part.slot)!;

      items.set(slot.target, [...(items.get(slot.target) ?? []), part.item]);

      if (part.path === null) continue;

      if (!targets.has(slot.target)) {
        // three renames nodes that repeat across scenes, so extras keep it
        const target = document
          .createNode(slot.target)
          .setExtras({ target: slot.target });

        targets.set(slot.target, target);
        scene.addChild(target);
      }

      const node = document
        .createNode(part.slot)
        .setTranslation(sc2ToGltfVector(slot.position))
        .setRotation(sc2ToGltfQuaternion(slot.rotation))
        .setScale(sc2ToGltfScale(slot.scale))
        .setExtras({ part: part.item });

      targets.get(slot.target)!.addChild(node);
    }

    const states = switcherStates(sc2, undefined, items);

    // attachments are layered over camouflages, so they only keep what they change
    for (const name in states) {
      if (states[name] === baseline[name]) delete states[name];
    }

    scene.setExtras({ attachment: attachment.id, states });
  }

  const io = new NodeIO();

  return await io.writeBinary(document);
}

export async function listAttachmentSlotFiles(
  vfs: AbstractVFS,
  vehicle: string,
) {
  const path = await readTankModelBasePath(vfs, vehicle);

  return new Set([tankParametersPath(vehicle), `${path}.sc2`]);
}
