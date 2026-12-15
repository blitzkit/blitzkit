import { customEntityLists, type CamouflagesYaml } from "@blitzkit/core";
import { NodeIO, PropertyType } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, prune, unpartition } from "@gltf-transform/functions";
import type { APIContext } from "astro";
import { api } from "../../../api/dynamic";
import { mixStaticPaths } from "../../../astro/mixStaticPaths";
import { SKIN_NUMBER } from "../../../config/skinNumber";
import { ChunkLayout, chunkLayout } from "../../../core/blitzkit/chunkLayout";
import {
  customizationParts,
  hasCustomizationPart,
} from "../../../core/blitzkit/customizationParts";
import { BlitzkitMaterialsCamouflage } from "../../../core/blitzkit/materialsCamouflage";
import { vfs } from "../../../core/blitzkit/vfs";
import { applySkinNumber } from "../../[...chunk_models_legendary]/[id]/skins/[skin].glb";
import { extractModel } from "../../[...chunk_models_tanks]/[id]/model.glb";
import { getStaticPaths as _getStaticPaths } from "../_index";

const camouflagesYaml = await vfs.yaml<CamouflagesYaml>(
  "Data/camouflages.yaml",
);

export const getStaticPaths = mixStaticPaths(_getStaticPaths, async () => {
  if (chunkLayout() !== ChunkLayout.Split) return [];

  return await attachmentPartPaths();
});

export async function GET({ props }: APIContext<{ part: string }>) {
  const model = await attachmentPart(props.part);

  return new Response(model);
}

export async function attachmentPartPaths() {
  const camouflages = await api.camouflages();
  const parts = new Set<string>();

  for (const camouflage of Object.values(camouflages.camouflages)) {
    if (camouflage.attachment !== true) continue;

    if (!(camouflage.key in camouflagesYaml)) {
      throw new Error(`Attachment ${camouflage.key} has no visuals`);
    }

    for (const entities of customEntityLists(camouflagesYaml[camouflage.key])) {
      for (const name in entities) parts.add(entities[name].item);
    }
  }

  const paths = [];

  for (const part of parts) {
    if (!(await hasCustomizationPart(part))) continue;

    paths.push({ params: { part }, props: { part } });
  }

  return paths;
}

// a customization part on its own, placed on each tank by its placements
export async function attachmentPart(part: string) {
  const nodeIO = new NodeIO().registerExtensions([
    ...ALL_EXTENSIONS,
    BlitzkitMaterialsCamouflage,
  ]);
  const document = await extractModel(vfs, customizationParts.get(part)!, true);

  applySkinNumber(document, SKIN_NUMBER);

  // TODO: port whether the tank's tiling camouflage paints its parts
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
