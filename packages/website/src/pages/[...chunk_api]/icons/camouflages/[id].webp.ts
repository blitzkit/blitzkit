import type { APIContext, GetStaticPathsItem } from "astro";
import { api } from "../../../../api/dynamic";
import { mixStaticPaths } from "../../../../astro/mixStaticPaths";
import { readPackedSprite } from "../../../../core/blitz/readSprite";
import { vfs } from "../../../../core/blitzkit/vfs";
import { getStaticPaths as _getStaticPaths } from "../../_index";

export const getStaticPaths = mixStaticPaths(_getStaticPaths, async () => {
  const definitions = await api.camouflages();
  const paths: GetStaticPathsItem[] = [];

  for (const camouflage of Object.values(definitions.camouflages)) {
    if (camouflage.icon === undefined || camouflage.icon === "") continue;

    const path = camouflage.icon.replace(/\.txt$/, "");

    const doubled = await vfs.resolve(`${path}@2x.packed.webp`);
    const single = await vfs.resolve(`${path}.packed.webp`);

    // voiceover_test points at a sprite the client doesn't ship
    if (doubled === null && single === null) continue;

    paths.push({ params: { id: camouflage.id }, props: { path } });
  }

  return paths;
});

export async function GET({ props }: APIContext<{ path: string }>) {
  const packed = (await vfs.resolve(`${props.path}@2x.packed.webp`))
    ? `${props.path}@2x.packed.webp`
    : `${props.path}.packed.webp`;
  return new Response(await readPackedSprite(packed));
}
