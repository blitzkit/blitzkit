import type { APIContext } from "astro";
import sharp from "sharp";
import { IMAGE_QUALITY } from "../../../../../config/images";
import {
  MAP_BANNER_HEIGHT,
  MAP_BANNER_PLACEHOLDER_FRAME,
  MAP_BANNER_WIDTH,
  MAP_BANNERS_SPRITE,
} from "../../../../../config/mapBanners";
import { MAP_COVER_ASPECT_RATIO } from "../../../../../config/mapCovers";
import {
  readAtlasSprite,
  readPackedSprite,
} from "../../../../../core/blitz/readSprite";
import { mapsYamlEntry } from "../../../../../core/maps/mapsYamlEntry";

export { getStaticPaths } from "../_index";

const loadingArtHeight = MAP_BANNER_WIDTH * MAP_COVER_ASPECT_RATIO;

export async function GET({ props }: APIContext<{ id: number }>) {
  const map = await mapsYamlEntry(props.id);

  if (map.spriteFrame !== MAP_BANNER_PLACEHOLDER_FRAME) {
    const banner = await readAtlasSprite(MAP_BANNERS_SPRITE, map.spriteFrame);

    return new Response(banner);
  }

  const loadingArt = await readPackedSprite(
    `Data/Gfx/UI/BattleLoadingScreen/${map.key}/BackgroundLoading.packed.webp`,
  );
  const bytes = await sharp(loadingArt)
    .resize(MAP_BANNER_WIDTH, loadingArtHeight, { fit: "fill" })
    .extract({
      left: 0,
      top: (loadingArtHeight - MAP_BANNER_HEIGHT) / 2,
      width: MAP_BANNER_WIDTH,
      height: MAP_BANNER_HEIGHT,
    })
    .webp({ quality: IMAGE_QUALITY })
    .toBuffer();

  return new Response(new Uint8Array(bytes));
}
