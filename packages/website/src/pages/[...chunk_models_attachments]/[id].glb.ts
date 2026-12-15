import {
  matchesVehicleFilter,
  resolveCustomEntities,
  Sc2ReadStream,
  type CamouflagesYaml,
  type TankParameters,
} from "@blitzkit/core";
import type { CamouflageDefinitions, TankDefinition } from "@blitzkit/protos";
import { Document, NodeIO, type Node } from "@gltf-transform/core";
import type { APIContext } from "astro";
import { api } from "../../api/dynamic";
import { mixStaticPaths } from "../../astro/mixStaticPaths";
import { ChunkLayout, chunkLayout } from "../../core/blitzkit/chunkLayout";
import { hasCustomizationPart } from "../../core/blitzkit/customizationParts";
import {
  sc2ToGltfQuaternion,
  sc2ToGltfScale,
  sc2ToGltfVector,
} from "../../core/blitzkit/sc2Axes";
import { switcherStates } from "../../core/blitzkit/switcherStates";
import { tankSlots } from "../../core/blitzkit/tankSlots";
import { vfs } from "../../core/blitzkit/vfs";
import { getStaticPaths as _getStaticPaths } from "./_index";

const camouflagesYaml = await vfs.yaml<CamouflagesYaml>(
  "Data/camouflages.yaml",
);

export const getStaticPaths = mixStaticPaths(_getStaticPaths, async () => {
  if (chunkLayout() !== ChunkLayout.Split) return [];

  return await attachmentPlacementPaths();
});

export async function GET({ props }: APIContext<{ id: number }>) {
  const model = await attachmentPlacements(props.id);

  return new Response(model);
}

// what the appearance panel lists, whether or not the tank has its slots
function tankAttachments(
  camouflages: CamouflageDefinitions,
  tank: TankDefinition,
) {
  return Object.values(camouflages.camouflages).filter(
    (camouflage) =>
      camouflage.attachment === true &&
      matchesVehicleFilter(camouflage.vehicle_filter!, tank),
  );
}

export async function attachmentPlacementPaths() {
  const tanks = await api.tanks();
  const camouflages = await api.camouflages();

  return Object.values(tanks.tanks)
    .filter((tank) => tankAttachments(camouflages, tank).length > 0)
    .map((tank) => ({ params: { id: tank.id }, props: { id: tank.id } }));
}

/**
 * Where a tank wears each attachment its filter takes: a scene per attachment
 * of empty slot nodes, each naming the part that goes in it, under the tank
 * nodes they hang off. The parts are models of their own that every tank
 * shares, which keeps thousands of tank and attachment pairs small.
 */
export async function attachmentPlacements(id: number) {
  const nodeIO = new NodeIO();
  const tanks = await api.tanks();
  const camouflages = await api.camouflages();
  const tank = tanks.tanks[id];
  const parameters = await vfs.yaml<TankParameters>(
    `Data/3d/Tanks/Parameters/${tank.nation}/${tank.dev_name}.yaml`,
  );
  const modelPath = parameters.resourcesPath.blitzModelPath.replace(
    /\.sc2$/,
    "",
  );
  const file = await vfs.file(`Data/3d/${modelPath}.sc2`);
  const sc2 = new Sc2ReadStream(file.buffer as ArrayBuffer).sc2();
  const slots = tankSlots(sc2);
  const baseline = switcherStates(sc2, undefined, new Map());
  const document = new Document();

  for (const attachment of tankAttachments(camouflages, tank)) {
    if (!(attachment.key in camouflagesYaml)) {
      throw new Error(`Attachment ${attachment.key} has no visuals`);
    }

    const entities = resolveCustomEntities(
      camouflagesYaml[attachment.key],
      tank.nation,
      tank.dev_name,
    );
    const scene = document.createScene();
    const parts = new Map<string, string[]>();
    const targets = new Map<string, Node>();

    for (const name in entities) {
      if (!slots.has(name)) continue;

      const slot = slots.get(name)!;
      const { item } = entities[name];

      parts.set(slot.target, [...(parts.get(slot.target) ?? []), item]);

      if (!(await hasCustomizationPart(item))) continue;

      if (!targets.has(slot.target)) {
        // three renames nodes that repeat across scenes, so extras keep it
        const target = document
          .createNode(slot.target)
          .setExtras({ target: slot.target });

        targets.set(slot.target, target);
        scene.addChild(target);
      }

      const node = document
        .createNode(name)
        .setTranslation(sc2ToGltfVector(slot.position))
        .setRotation(sc2ToGltfQuaternion(slot.rotation))
        .setScale(sc2ToGltfScale(slot.scale))
        .setExtras({ part: item });

      targets.get(slot.target)!.addChild(node);
    }

    const states = switcherStates(sc2, undefined, parts);

    // attachments are layered over camouflages, so they only keep what they change
    for (const name in states) {
      if (states[name] === baseline[name]) delete states[name];
    }

    scene.setExtras({ attachment: attachment.id, states });
  }

  return await nodeIO.writeBinary(document);
}
