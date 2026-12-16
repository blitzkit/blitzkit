import { mixStaticPaths } from "../../../astro/mixStaticPaths";
import { ChunkLayout, chunkLayout } from "../../../core/blitzkit/chunkLayout";
import { attachmentPartPaths } from "../../[...chunk_models_attachments]/parts/[part].glb";
import { getStaticPaths as _getStaticPaths } from "../_index";

export { GET } from "../../[...chunk_models_attachments]/parts/[part].glb";

export const getStaticPaths = mixStaticPaths(_getStaticPaths, async () => {
  if (chunkLayout() !== ChunkLayout.Shared) return [];

  return await attachmentPartPaths();
});
