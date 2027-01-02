import type { APIContext } from "astro";
import { api } from "../../../../api/dynamic";
import { mixStaticPaths } from "../../../../astro/mixStaticPaths";
import {
  camouflageTextures,
  CamouflageTextureMap,
  type CamouflageTexture,
} from "../../../../core/blitzkit/camouflageTextures";
import { getStaticPaths as _getStaticPaths } from "../../_index";
import { modelTextures } from "../../../../core/blitzkit/modelTextures";

const definitions = await api.camouflages();

export const getStaticPaths = mixStaticPaths(_getStaticPaths, async () =>
  camouflageTextures(definitions).map(({ map, path }) => ({
    params: { map, texture: path },
    props: { map, path },
  })),
);

function readCamouflageTexture({ map, path }: CamouflageTexture) {
  const texturePath = `Data/3d/Tanks/Camouflages/${path}.tex`;

  switch (map) {
    case CamouflageTextureMap.Color:
      return modelTextures.camouflageColor(texturePath);

    case CamouflageTextureMap.Alpha:
      return modelTextures.camouflageAlpha(texturePath);

    case CamouflageTextureMap.Normal:
      return modelTextures.normal(texturePath, true);

    case CamouflageTextureMap.RoughnessMetallic:
      return modelTextures.roughnessMetallic(texturePath);
  }
}

export async function GET({ props }: APIContext<CamouflageTexture>) {
  const image = await readCamouflageTexture(props);
  const bytes = new Uint8Array(image);

  return new Response(bytes);
}
