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

    // its sprite isn't shipped
    if (camouflage.key === "voiceover_test") continue;

    paths.push({
      params: { id: camouflage.id },
      props: { path: camouflage.icon.replace(/\.txt$/, "") },
    });
  }

  return paths;
});

export async function GET({ props }: APIContext<{ path: string }>) {
  const packed = (await vfs.resolve(`${props.path}@2x.packed.webp`))
    ? `${props.path}@2x.packed.webp`
    : `${props.path}.packed.webp`;
  return new Response(await readPackedSprite(packed));
}
