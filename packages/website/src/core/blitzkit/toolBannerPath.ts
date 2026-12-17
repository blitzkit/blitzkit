const BANNER_EXTENSIONS = ["webp", "png", "jpg", "jpeg"];

export async function toolBannerPath(tool: string) {
  for (const extension of BANNER_EXTENSIONS) {
    const path = `src/media/banners/${tool}.${extension}`;
    const exists = await Bun.file(path).exists();

    if (exists) return path;
  }

  throw new Error(`Missing banner for tool "${tool}"`);
}
