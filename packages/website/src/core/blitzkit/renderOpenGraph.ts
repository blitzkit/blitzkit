import { readFile } from "fs/promises";
import { createRequire } from "module";
import type { ReactNode } from "react";
import satori, { type SatoriOptions } from "satori";
import sharp, { type SharpInput } from "sharp";
import { IMAGE_QUALITY } from "../../config/images";
import {
  OPEN_GRAPH_FONT_SUBSETS,
  OPEN_GRAPH_FONT_WEIGHTS,
  OPEN_GRAPH_HEIGHT,
  OPEN_GRAPH_WIDTH,
} from "../../config/openGraph";

const require = createRequire(import.meta.url);
let fonts: Promise<SatoriOptions["fonts"]> | null = null;

async function loadFonts() {
  const loads = OPEN_GRAPH_FONT_SUBSETS.flatMap((subset) =>
    OPEN_GRAPH_FONT_WEIGHTS.map(async (weight) => {
      const path = require.resolve(
        `@fontsource/roboto/files/roboto-${subset}-${weight}-normal.woff`,
      );
      const data = await readFile(path);

      return { name: "Roboto", data, weight, style: "normal" as const };
    }),
  );

  return await Promise.all(loads);
}

// satori inlines image bytes into the SVG untouched and only scales them at
// raster time, so pre-shrink here to keep every render from embedding and
// decoding the full-size source; this also converts WebP, which satori can't read
export async function openGraphImage(input: SharpInput, width: number) {
  const buffer = await sharp(input).resize({ width }).png().toBuffer();

  return `data:image/png;base64,${buffer.toString("base64")}`;
}

export async function renderOpenGraph(node: ReactNode) {
  if (fonts === null) fonts = loadFonts();

  const loadedFonts = await fonts;
  const svg = await satori(node, {
    width: OPEN_GRAPH_WIDTH,
    height: OPEN_GRAPH_HEIGHT,
    fonts: loadedFonts,
  });
  const svgBuffer = Buffer.from(svg);
  const webp = await sharp(svgBuffer)
    .webp({ quality: IMAGE_QUALITY })
    .toBuffer();

  return new Uint8Array(webp);
}

export async function openGraphResponse(node: ReactNode) {
  const image = await renderOpenGraph(node);

  return new Response(image);
}
