import type { APIContext } from "astro";
import sharp from "sharp";
import { mixStaticPaths } from "../../../../astro/mixStaticPaths";
import type { StuffMediaProps } from "../../../../astro/stuffMedia";
import { BACKGROUND_THUMBNAIL_WIDTH } from "../../../../config/gallery";
import { IMAGE_QUALITY } from "../../../../config/images";
import { getStaticPaths as _getStaticPaths } from "../../_index";
import { fullBackgroundPaths } from "./full.webp";

export const getStaticPaths = mixStaticPaths(
  _getStaticPaths,
  fullBackgroundPaths,
);

// The full background scaled down to a gallery card, still animated if it was
export async function GET({ props }: APIContext<StuffMediaProps>) {
  const response = await fetch(props.url);

  if (!response.ok) {
    throw new Error(`${props.url} responded with ${response.status}`);
  }

  const body = await response.arrayBuffer();
  const thumbnail = await sharp(body, { animated: true })
    .resize({ width: BACKGROUND_THUMBNAIL_WIDTH, withoutEnlargement: true })
    .webp({ quality: IMAGE_QUALITY })
    .toBuffer();

  return new Response(new Uint8Array(thumbnail));
}
