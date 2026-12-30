import type { APIContext, GetStaticPathsItem } from "astro";
import { api } from "../../../../../api/dynamic";
import { mixStaticPaths } from "../../../../../astro/mixStaticPaths";
import { FLAG_SPRITES, FLAGS_DIRECTORY } from "../../../../../config/flags";
import {
  readPackedSprite,
  type PackedSpriteProps,
} from "../../../../../core/blitz/readSprite";
import { getStaticPaths as _getStaticPaths } from "../../../_index";

const gameDefinitions = await api.game();

export const getStaticPaths = mixStaticPaths(_getStaticPaths, () => {
  const paths: GetStaticPathsItem[] = [];

  for (const nation of gameDefinitions.nations) {
    for (const [style, { kind, suffix }] of FLAG_SPRITES) {
      const props = {
        packed: `${FLAGS_DIRECTORY}/flag_${kind}_${nation}${suffix}.packed.webp`,
      } satisfies PackedSpriteProps;

      paths.push({ params: { nation, style }, props });
    }
  }

  return paths;
});

export async function GET({ props }: APIContext<PackedSpriteProps>) {
  return new Response(await readPackedSprite(props.packed));
}
