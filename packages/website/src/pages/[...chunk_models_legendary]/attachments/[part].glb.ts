import { customEntityLists, type CamouflagesYaml } from "@blitzkit/core";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import type { APIContext } from "astro";
import { api } from "../../../api/dynamic";
import { mixStaticPaths } from "../../../astro/mixStaticPaths";
import { customizationParts } from "../../../core/blitzkit/customizationParts";
import { modelTextures } from "../../../core/blitzkit/modelTextures";
import { vfs } from "../../../core/blitzkit/vfs";
import { BlitzkitParticleEffectExtension } from "@blitzkit/core/src/models/particles/extension";
import { extractModel } from "@blitzkit/core/src/models/extractModel";
import { getStaticPaths as _getStaticPaths } from "../_index";

const camouflages = await api.camouflages();
const camouflagesYaml = await vfs.yaml<CamouflagesYaml>(
  "Data/camouflages.yaml",
);

export const getStaticPaths = mixStaticPaths(_getStaticPaths, () => {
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

  return [...parts]
    .filter((part) => customizationParts.has(part))
    .map((part) => ({ params: { part }, props: { part } }));
});

// a customization part on its own, which every tank's attachments.glb places
export async function GET({ props }: APIContext<{ part: string }>) {
  const nodeIO = new NodeIO().registerExtensions([
    ...ALL_EXTENSIONS,
    BlitzkitParticleEffectExtension,
  ]);
  const path = customizationParts.get(props.part)!;
  const model = await extractModel(vfs, modelTextures, path, true);
  const bytes = await nodeIO.writeBinary(model);

  return new Response(bytes);
}
