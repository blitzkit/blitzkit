/**
 * Where tiling camouflages and attachments build. PUBLIC_NEWCHUNK=1 gives each
 * a chunk of its own, models_camouflages and models_attachments; otherwise
 * tiling camouflages go to media and attachments to models_legendary beside
 * the skins.
 */
export enum ChunkLayout {
  Shared,
  Split,
}

export function chunkLayout() {
  return import.meta.env.PUBLIC_NEWCHUNK === "1"
    ? ChunkLayout.Split
    : ChunkLayout.Shared;
}
