import type { APIContext } from "astro";
import { readPackedSprite } from "../../../../../core/blitz/readSprite";
import { mapsYamlEntry } from "../../../../../core/maps/mapsYamlEntry";

export { getStaticPaths } from "../_index";

export async function GET({ props }: APIContext<{ id: number }>) {
  const { key } = await mapsYamlEntry(props.id);
  const icon = await readPackedSprite(
    `Data/Gfx/UI/BattleScreenHUD/minimap/${key}/MiniMapSmall@2x.packed.webp`,
  );

  return new Response(icon);
}
