import type { APIContext } from "astro";
import { mixStaticPaths } from "../../../../astro/mixStaticPaths";
import {
  MAP_HUD_SPRITE_DIRECTORY,
  MINIMAP_SPRITES,
  MinimapSprite,
} from "../../../../config/mapSketch";
import { readDiscreteSprite } from "../../../../core/blitz/readSprite";
import { getStaticPaths as _getStaticPaths } from "../../_index";

export const getStaticPaths = mixStaticPaths(_getStaticPaths, async () =>
  Object.values(MinimapSprite).map((sprite) => ({
    params: { sprite },
    props: { sprite },
  })),
);

export async function GET({ props }: APIContext<{ sprite: MinimapSprite }>) {
  const { name, frame } = MINIMAP_SPRITES.get(props.sprite)!;
  const bytes = await readDiscreteSprite(
    `${MAP_HUD_SPRITE_DIRECTORY}/${name}.txt`,
    `${MAP_HUD_SPRITE_DIRECTORY}/texture0@2x.packed.webp`,
    frame,
  );

  return new Response(bytes);
}
