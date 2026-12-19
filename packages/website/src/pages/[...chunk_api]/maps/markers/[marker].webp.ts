import type { APIContext } from "astro";
import { mixStaticPaths } from "../../../../astro/mixStaticPaths";
import {
  MAP_HUD_SPRITE_DIRECTORY,
  MAP_SKETCH_MARKER_SPRITES,
  MAP_SKETCH_MARKERS,
  MapSketchMarker,
} from "../../../../config/mapSketch";
import { readDiscreteSprite } from "../../../../core/blitz/readSprite";
import { getStaticPaths as _getStaticPaths } from "../../_index";

export const getStaticPaths = mixStaticPaths(_getStaticPaths, async () =>
  MAP_SKETCH_MARKERS.map((marker) => ({
    params: { marker },
    props: { marker },
  })),
);

export async function GET({ props }: APIContext<{ marker: MapSketchMarker }>) {
  const sprite = MAP_SKETCH_MARKER_SPRITES.get(props.marker)!;
  const bytes = await readDiscreteSprite(
    `${MAP_HUD_SPRITE_DIRECTORY}/${sprite}.txt`,
    `${MAP_HUD_SPRITE_DIRECTORY}/texture0@2x.packed.webp`,
  );

  return new Response(bytes);
}
