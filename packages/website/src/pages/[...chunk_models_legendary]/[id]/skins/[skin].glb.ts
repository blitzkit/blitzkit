import {
  resolveCustomEntities,
  Sc2ReadStream,
  type CamouflagesXml,
  type CamouflagesYaml,
  type TankParameters,
} from "@blitzkit/core";
import {
  Document,
  Material,
  Node,
  NodeIO,
  PropertyType,
  Scene,
} from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import {
  dedup,
  mergeDocuments,
  prune,
  unpartition,
} from "@gltf-transform/functions";
import type { APIContext } from "astro";
import { api } from "../../../../api/dynamic";
import { BlitzkitMaterialsCamouflage } from "../../../../core/blitzkit/materialsCamouflage";
import { mixStaticPaths } from "../../../../astro/mixStaticPaths";
import {
  customizationParts,
  hasCustomizationPart,
} from "../../../../core/blitzkit/customizationParts";
import {
  sc2ToGltfQuaternion,
  sc2ToGltfScale,
  sc2ToGltfVector,
} from "../../../../core/blitzkit/sc2Axes";
import { SKIN_NUMBER } from "../../../../config/skinNumber";
import { switcherStates } from "../../../../core/blitzkit/switcherStates";
import { tankSlots } from "../../../../core/blitzkit/tankSlots";
import { vfs } from "../../../../core/blitzkit/vfs";
import {
  extractMaterials,
  extractModel,
} from "../../../[...chunk_models_tanks]/[id]/model.glb";
import { getStaticPaths as _getStaticPaths } from "../../_index";

const SKIN_NUMBER_SLOTS = 5;
const DIGIT_COLUMNS = 5;
const DIGIT_ROWS = 2;

export const getStaticPaths = mixStaticPaths(_getStaticPaths, async () => {
  const camouflages = await api.camouflages();

  return Object.values(camouflages.camouflages)
    .filter(
      (camouflage) =>
        camouflage.tank_id !== undefined && camouflage.attachment !== true,
    )
    .map((camouflage) => ({
      params: { id: camouflage.tank_id!, skin: camouflage.id },
      props: { skin: camouflage.id },
    }));
});

const camouflagesXml = await vfs.xml<{ root: CamouflagesXml }>(
  "Data/XML/item_defs/vehicles/common/camouflages.xml",
);
const camouflagesYaml = await vfs.yaml<CamouflagesYaml>(
  "Data/camouflages.yaml",
);

export async function GET({ props }: APIContext<{ skin: number }>) {
  const model = await camouflageModel(props.skin);

  return new Response(model);
}

async function camouflageModel(id: number) {
  const nodeIO = new NodeIO().registerExtensions([
    ...ALL_EXTENSIONS,
    BlitzkitMaterialsCamouflage,
  ]);
  const key = Object.keys(camouflagesXml.root.camouflages).find(
    (key) => camouflagesXml.root.camouflages[key].id === id,
  )!;
  const include = camouflagesXml.root.camouflages[key].vehicleFilter.include;
  const [nation, tankKey] = (
    include as { vehicle: { name: string } }
  ).vehicle.name.split(":");
  const customEntities = resolveCustomEntities(
    camouflagesYaml[key],
    nation,
    tankKey,
  );
  const preset =
    camouflagesYaml[key].preset ??
    camouflagesYaml[key].override?.[nation]?.override?.[tankKey]?.preset;
  const parameters = await vfs.yaml<TankParameters>(
    `Data/3d/Tanks/Parameters/${nation}/${tankKey}.yaml`,
  );
  const modelPath = parameters.resourcesPath.blitzModelPath.replace(
    /\.sc2$/,
    "",
  );
  const basePath = `Data/3d/${modelPath}`;
  const sc2 = new Sc2ReadStream(
    (await vfs.file(`${basePath}.sc2`)).buffer as ArrayBuffer,
  ).sc2();
  const slots = tankSlots(sc2);
  const attachments = new Map<string, string[]>();

  for (const name in customEntities) {
    if (!slots.has(name)) continue;

    const { target } = slots.get(name)!;

    attachments.set(target, [
      ...(attachments.get(target) ?? []),
      customEntities[name].item,
    ]);
  }

  const states = switcherStates(sc2, preset, attachments);
  const document = new Document();
  const scene = document.createScene();
  const targets = new Map<string, Node>();

  document.createBuffer();

  if (preset !== undefined) {
    const materials = await extractMaterials(document, sc2, basePath, preset);

    // parts may share these names, so mark the ones that replace the tank's
    for (const material of materials.values()) {
      if (!(material instanceof Material)) continue;

      material.setExtras({ ...material.getExtras(), camouflage: true });
    }
  }

  for (const name in customEntities) {
    const { item } = customEntities[name];

    if (!slots.has(name) || !(await hasCustomizationPart(item))) continue;

    const slot = slots.get(name)!;
    const part = await extractModel(
      vfs,
      customizationParts.get(item)!,
      true,
      preset,
    );
    const map = mergeDocuments(document, part);
    const partScene = map.get(part.getRoot().listScenes()[0]) as Scene;
    const node = document
      .createNode(name)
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

  // a tank wears a skin or a tiling camouflage, never both, so their masks go
  for (const material of document.getRoot().listMaterials()) {
    material.setExtension(BlitzkitMaterialsCamouflage.EXTENSION_NAME, null);
  }

  await document.transform(
    prune({ propertyTypes: [PropertyType.TEXTURE] }),
    dedup({ propertyTypes: [PropertyType.ACCESSOR, PropertyType.TEXTURE] }),
    unpartition(),
  );

  return await nodeIO.writeBinary(document);
}

export function applySkinNumber(document: Document, number: string) {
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
    const column = cell % DIGIT_COLUMNS;
    const row = Math.floor(cell / DIGIT_COLUMNS);

    node.traverse((child) => {
      for (const primitive of child.getMesh()?.listPrimitives() ?? []) {
        const uvs = primitive.getAttribute("TEXCOORD_0")?.clone();

        if (!uvs) continue;

        for (let index = 0; index < uvs.getCount(); index++) {
          const [u, v] = uvs.getElement(index, [0, 0]) as [number, number];

          uvs.setElement(index, [
            (column + u) / DIGIT_COLUMNS,
            (row + v) / DIGIT_ROWS,
          ]);
        }

        primitive.setAttribute("TEXCOORD_0", uvs);
      }
    });
  }
}
