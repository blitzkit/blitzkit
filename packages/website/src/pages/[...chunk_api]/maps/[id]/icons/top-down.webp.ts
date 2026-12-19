import type { APIContext } from "astro";
import { existsSync } from "fs";
import { readFile } from "fs/promises";
import {
  MAP_COVERS_DIRECTORY,
  MapCoverKind,
} from "../../../../../config/mapCovers";

export { getStaticPaths } from "../_index";

export async function GET({ props }: APIContext<{ id: number }>) {
  const path = `${MAP_COVERS_DIRECTORY}/${MapCoverKind.TopDown}/${props.id}.webp`;

  if (!existsSync(path)) {
    throw new Error(
      `Map ${props.id} has no top-down render at ${path}; bake it with scripts/render-map-covers.sh ${props.id} --view=${MapCoverKind.TopDown}`,
    );
  }

  const bytes = await readFile(path);

  return new Response(new Uint8Array(bytes));
}
