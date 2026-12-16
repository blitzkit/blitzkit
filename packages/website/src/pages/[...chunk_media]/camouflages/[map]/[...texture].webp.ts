import { mixStaticPaths } from "../../../../astro/mixStaticPaths";
import {
  ChunkLayout,
  chunkLayout,
} from "../../../../core/blitzkit/chunkLayout";
import { camouflageTexturePaths } from "../../../[...chunk_models_camouflages]/[map]/[...texture].webp";
import { getStaticPaths as _getStaticPaths } from "../../_index";

export { GET } from "../../../[...chunk_models_camouflages]/[map]/[...texture].webp";

export const getStaticPaths = mixStaticPaths(_getStaticPaths, async () => {
  if (chunkLayout() !== ChunkLayout.Shared) return [];

  return await camouflageTexturePaths();
});
