import { mixStaticPaths } from "../../../astro/mixStaticPaths";
import { ChunkLayout, chunkLayout } from "../../../core/blitzkit/chunkLayout";
import { attachmentPlacementPaths } from "../../[...chunk_models_attachments]/[id].glb";
import { getStaticPaths as _getStaticPaths } from "../_index";

export { GET } from "../../[...chunk_models_attachments]/[id].glb";

export const getStaticPaths = mixStaticPaths(_getStaticPaths, async () => {
  if (chunkLayout() !== ChunkLayout.Shared) return [];

  return await attachmentPlacementPaths();
});
