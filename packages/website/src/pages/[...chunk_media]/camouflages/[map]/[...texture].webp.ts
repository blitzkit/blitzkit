import type { APIContext } from "astro";
import { api } from "../../../../api/dynamic";
import { mixStaticPaths } from "../../../../astro/mixStaticPaths";
import {
  camouflageTextures,
  CamouflageTextureMap,
  type CamouflageTexture,
} from "../../../../core/blitzkit/camouflageTextures";
import { getStaticPaths as _getStaticPaths } from "../../_index";
import {
  readCamouflageAlpha,
  readCamouflageColor,
  readCamouflageOpaqueSwatch,
  readCamouflageSwatch,
  readNormal,
  readRoughnessMetallic,
} from "../../../[...chunk_models_tanks]/[id]/model.glb";

export const getStaticPaths = mixStaticPaths(_getStaticPaths, async () => {
  const definitions = await api.camouflages();

  return camouflageTextures(definitions).map(({ map, path }) => ({
    params: { map, texture: path },
    props: { map, path },
  }));
});

function readCamouflageTexture({ map, path }: CamouflageTexture) {
  const texturePath = `Data/3d/Tanks/Camouflages/${path}.tex`;

  switch (map) {
    case CamouflageTextureMap.Color:
      return readCamouflageColor(texturePath);

    case CamouflageTextureMap.Alpha:
      return readCamouflageAlpha(texturePath);

    case CamouflageTextureMap.Swatch:
      return readCamouflageSwatch(texturePath);

    case CamouflageTextureMap.OpaqueSwatch:
      return readCamouflageOpaqueSwatch(texturePath);

    case CamouflageTextureMap.Normal:
      return readNormal(texturePath, true);

    case CamouflageTextureMap.RoughnessMetallic:
      return readRoughnessMetallic(texturePath);
  }
}

export async function GET({ props }: APIContext<CamouflageTexture>) {
  const image = await readCamouflageTexture(props);
  const bytes = new Uint8Array(image);

  return new Response(bytes);
}
