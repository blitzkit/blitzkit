import type { APIContext } from "astro";
import sharp from "sharp";
import { IMAGE_QUALITY } from "../../../../../config/images";
import {
  MAP_COVER_ASPECT_RATIO,
  MAP_COVER_WIDTH,
} from "../../../../../config/mapCovers";
import { readPackedSprite } from "../../../../../core/blitz/readSprite";
import { mapsYamlEntry } from "../../../../../core/maps/mapsYamlEntry";

export { getStaticPaths } from "../_index";

export async function GET({ props }: APIContext<{ id: number }>) {
  const { key } = await mapsYamlEntry(props.id);
  const icon = await readPackedSprite(
    `Data/Gfx/UI/BattleLoadingScreen/${key}/BackgroundLoading.packed.webp`,
  );
  const bytes = await sharp(icon)
    .resize(MAP_COVER_WIDTH, MAP_COVER_WIDTH * MAP_COVER_ASPECT_RATIO, {
      fit: "fill",
    })
    .webp({ quality: IMAGE_QUALITY })
    .toBuffer();

  return new Response(new Uint8Array(bytes));
}
