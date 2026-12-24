import {
  parseHierarchies,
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
import { dedup, mergeDocuments, unpartition } from "@gltf-transform/functions";
import type { APIContext } from "astro";
import type { Vector3Tuple, Vector4Tuple } from "three";
import { api } from "../../../../api/dynamic";
import { mixStaticPaths } from "../../../../astro/mixStaticPaths";
import { SKIN_NUMBER } from "../../../../config/skinNumber";
import { MaterialEffectsExtension } from "../../../../three/materialEffects/extension";
import { ParticleEffectExtension } from "../../../../three/particles/extension";
import {
  sc2ToGltfQuaternion,
  sc2ToGltfScale,
  sc2ToGltfVector,
} from "../../../../core/blitzkit/sc2Axes";
import { switcherStates } from "../../../../core/blitzkit/switcherStates";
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
    .filter((camouflage) => camouflage.tank_id)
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
const customization = await vfs.yaml<
  Record<string, { Name: string; Path: string }>
>("Data/3d/Customization.yaml");

export async function GET({ props }: APIContext<{ skin: number }>) {
  const nodeIO = new NodeIO().registerExtensions([
    ...ALL_EXTENSIONS,
    MaterialEffectsExtension,
    ParticleEffectExtension,
  ]);

  const items = new Map(
    Object.values(customization).map(({ Name, Path }) => [
      Name,
      Path.replace(/\.sc2$/, ""),
    ]),
  );
  const key = Object.keys(camouflagesXml.root.camouflages).find(
    (key) => camouflagesXml.root.camouflages[key].id === props.skin,
  )!;
  const include = camouflagesXml.root.camouflages[key].vehicleFilter.include;
  const [nation, tankKey] = (
    include as { vehicle: { name: string } }
  ).vehicle.name.split(":");
  const { customEntities } = camouflagesYaml[key];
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
  const slots: Record<
    string,
    {
      target: string;
      position: Vector3Tuple;
      rotation: Vector4Tuple;
      scale: Vector3Tuple;
    }
  > = {};

  parseHierarchies(sc2["#hierarchy"], null, (hierarchy, components) => {
    for (const component of components) {
      if (component["comp.typename"] === "NewSlotComponent") {
        for (const slot of Object.values(component.slots)) {
          slots[slot.name] = {
            target: hierarchy.name,
            position: slot.transform.position,
            rotation: slot.transform.rotation,
            scale: slot.transform.scale,
          };
        }
      }

      if (component["comp.typename"] === "SlotComponent") {
        slots[component["sc.slotName"]] = {
          target: hierarchy.name,
          position: component["sc.attachmentTranslation"] as Vector3Tuple,
          rotation: component["sc.attachmentRotation"] as Vector4Tuple,
          scale: component["sc.attachmentScale"] as Vector3Tuple,
        };
      }
    }

    return null;
  });

  const attachments = new Map<string, string[]>();

  for (const name in customEntities) {
    const slot = slots[name];

    if (!slot) continue;

    attachments.set(slot.target, [
      ...(attachments.get(slot.target) ?? []),
      customEntities[name].item,
    ]);
  }

  const states = switcherStates(sc2, preset, attachments);

  // attachments are layered over camouflages, so they only keep what they change
  if (camouflagesXml.root.camouflages[key].kind === "customization") {
    const baseline = switcherStates(sc2, preset, new Map());

    for (const name in states) {
      if (states[name] === baseline[name]) delete states[name];
    }
  }
  const document = new Document();
  const scene = document.createScene();
  const targets = new Map<string, Node>();

  document.createBuffer();

  if (preset) {
    const materials = await extractMaterials(document, sc2, basePath, preset);

    // parts may share these names, so mark the ones that replace the tank's
    for (const material of materials.values()) {
      if (!(material instanceof Material)) continue;

      material.setExtras({ ...material.getExtras(), camouflage: true });
    }
  }

  for (const name in customEntities) {
    const slot = slots[name];
    const path = items.get(customEntities[name].item);

    if (
      !slot ||
      !path ||
      !(await vfs.resolve(`${path}.sc2`)) ||
      !(await vfs.resolve(`${path}.scg`))
    ) {
      continue;
    }

    const part = await extractModel(vfs, path, true, preset);
    const map = mergeDocuments(document, part);
    const partScene = map.get(part.getRoot().listScenes()[0]) as Scene;
    const node = document
      .createNode(name)
      .setTranslation(sc2ToGltfVector(slot.position))
      .setRotation(sc2ToGltfQuaternion(slot.rotation))
      .setScale(sc2ToGltfScale(slot.scale));
    let target = targets.get(slot.target);

    if (!target) {
      target = document.createNode(slot.target);
      targets.set(slot.target, target);
      scene.addChild(target);
    }

    for (const child of partScene.listChildren()) {
      node.addChild(child as Node);
    }

    partScene.dispose();
    target.addChild(node);
  }

  scene.setExtras({ states });

  applySkinNumber(document, SKIN_NUMBER);

  await document.transform(
    dedup({ propertyTypes: [PropertyType.ACCESSOR, PropertyType.TEXTURE] }),
    unpartition(),
  );

  return new Response(await nodeIO.writeBinary(document));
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
