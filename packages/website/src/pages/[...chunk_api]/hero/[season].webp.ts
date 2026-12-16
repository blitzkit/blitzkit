import type { APIContext, GetStaticPathsItem } from "astro";
import { readdirSync } from "fs";
import { parse } from "path";
import sharp from "sharp";
import { IMAGE_QUALITY } from "../../../config/images";
import { mixStaticPaths } from "../../../astro/mixStaticPaths";
import { SEASON_HEROS } from "../../../core/blitzkit/seasonHeroPath";
import { getStaticPaths as _getStaticPaths } from "../_index";

interface HeroProps {
  path: string;
}

const HERO_HEIGHT = 800;

export const getStaticPaths = mixStaticPaths(_getStaticPaths, () =>
  readdirSync(SEASON_HEROS).map(
    (file) =>
      ({
        params: { season: parse(file).name },
        props: { path: `${SEASON_HEROS}/${file}` } satisfies HeroProps,
      }) satisfies GetStaticPathsItem,
  ),
);

export async function GET({ props }: APIContext<HeroProps>) {
  const image = await sharp(props.path)
    .resize({ height: HERO_HEIGHT })
    .webp({ quality: IMAGE_QUALITY })
    .toBuffer();

  return new Response(new Uint8Array(image));
}
