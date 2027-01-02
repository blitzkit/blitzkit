import type { AbstractVFS } from "@blitzkit/vfs";
import {
  Document,
  Material,
  Node,
  NodeIO,
  PropertyType,
  Scene,
} from "@gltf-transform/core";
import { dedup, mergeDocuments, unpartition } from "@gltf-transform/functions";
import { tankParametersPath } from "../blitz/skinPresets";
import {
  SKIN_DIGIT_COLUMNS,
  SKIN_DIGIT_ROWS,
  SKIN_NUMBER,
  SKIN_NUMBER_SLOTS,
} from "../config/skinNumber";
import type { CustomPart } from "./customPart";
import { extractModel } from "./extractModel";
import { ModelFiles } from "./modelFiles";
import { extractMaterials } from "./materials";
import { ModelTextures } from "./modelTextures";
import { BlitzkitParticleEffectExtension } from "./particles/extension";
import {
  sc2ToGltfQuaternion,
  sc2ToGltfScale,
  sc2ToGltfVector,
} from "./sc2Axes";
import { switcherStates } from "./switcherStates";
import { readTankModelBasePath } from "./tankModel";
import { tankSlots } from "./tankSlots";

// A camouflage that changes the model of its only tank
export interface Skin {
  // `nation:tankKey`
  vehicle: string;
  // The textures that replace the tank's own
  preset?: string;
  parts: CustomPart[];
}

export async function readSkinModel(
  vfs: AbstractVFS,
  { vehicle, preset, parts }: Skin,
) {
  const files = new ModelFiles(vfs);
  const modelTextures = new ModelTextures(vfs);
  const path = await readTankModelBasePath(vfs, vehicle);
  const sc2 = await files.addSc2(path);
  const slots = tankSlots(sc2);
  const attachments = new Map<string, string[]>();

  for (const { slot, item } of parts) {
    if (!slots.has(slot)) continue;

    const { target } = slots.get(slot)!;

    attachments.set(target, [...(attachments.get(target) ?? []), item]);
  }

  const states = switcherStates(sc2, preset, attachments);
  const document = new Document();
  const scene = document.createScene();
  const targets = new Map<string, Node>();

  document.createBuffer();

  if (preset !== undefined) {
    const materials = await extractMaterials(
      document,
      sc2,
      modelTextures,
      path,
      preset,
    );

    // parts may share these names, so mark the ones that replace the tank's
    for (const material of materials.values()) {
      if (!(material instanceof Material)) continue;

      material.setExtras({ ...material.getExtras(), camouflage: true });
    }
  }

  for (const part of parts) {
    if (!slots.has(part.slot) || part.path === null) continue;

    const slot = slots.get(part.slot)!;
    const model = await extractModel(
      vfs,
      modelTextures,
      part.path,
      true,
      preset,
    );
    const map = mergeDocuments(document, model);
    const partScene = map.get(model.getRoot().listScenes()[0]) as Scene;
    const node = document
      .createNode(part.slot)
      .setTranslation(sc2ToGltfVector(slot.position))
      .setRotation(sc2ToGltfQuaternion(slot.rotation))
      .setScale(sc2ToGltfScale(slot.scale));

    if (!targets.has(slot.target)) {
      const target = document.createNode(slot.target);

      targets.set(slot.target, target);
      scene.addChild(target);
    }

    for (const child of partScene.listChildren()) {
      node.addChild(child as Node);
    }

    partScene.dispose();
    targets.get(slot.target)!.addChild(node);
  }

  scene.setExtras({ states });

  applySkinNumber(document, SKIN_NUMBER);

  await document.transform(
    dedup({ propertyTypes: [PropertyType.ACCESSOR, PropertyType.TEXTURE] }),
    unpartition(),
  );

  const io = new NodeIO().registerExtensions([BlitzkitParticleEffectExtension]);

  return await io.writeBinary(document);
}

export async function listSkinModelFiles(
  vfs: AbstractVFS,
  { vehicle, preset, parts }: Skin,
) {
  const files = new ModelFiles(vfs);
  const path = await readTankModelBasePath(vfs, vehicle);
  const sc2 = await files.addSc2(path);
  const slots = tankSlots(sc2);

  files.read.add(tankParametersPath(vehicle));

  if (preset !== undefined) {
    await files.addMaterials(sc2, path, preset, false);
  }

  for (const part of parts) {
    if (!slots.has(part.slot) || part.path === null) continue;

    await files.addModel(part.path, true, preset);
  }

  return files;
}

function applySkinNumber(document: Document, number: string) {
  const start = Math.ceil((SKIN_NUMBER_SLOTS - number.length) / 2) + 1;

  for (const node of document.getRoot().listNodes()) {
    const match = node.getName().match(/_number_\d+_(\d+)$/);

    if (!match) continue;

    const digit = number[Number(match[1]) - start];

    if (digit === undefined) {
      node.dispose();
      continue;
    }

    const cell = (Number(digit) + 9) % 10;
    const column = cell % SKIN_DIGIT_COLUMNS;
    const row = Math.floor(cell / SKIN_DIGIT_COLUMNS);

    node.traverse((child) => {
      for (const primitive of child.getMesh()?.listPrimitives() ?? []) {
        const uvs = primitive.getAttribute("TEXCOORD_0")?.clone();

        if (!uvs) continue;

        for (let index = 0; index < uvs.getCount(); index++) {
          const [u, v] = uvs.getElement(index, [0, 0]) as [number, number];

          uvs.setElement(index, [
            (column + u) / SKIN_DIGIT_COLUMNS,
            (row + v) / SKIN_DIGIT_ROWS,
          ]);
        }

        primitive.setAttribute("TEXCOORD_0", uvs);
      }
    });
  }
}
