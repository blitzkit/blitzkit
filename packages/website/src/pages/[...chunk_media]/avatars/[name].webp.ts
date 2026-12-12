import { StuffType, type PlayerAvatarParams } from "@blitzkit/core";
import { api } from "../../../api/dynamic";
import { mixStaticPaths } from "../../../astro/mixStaticPaths";
import type { StuffMediaProps } from "../../../astro/stuffMedia";
import { getStaticPaths as _getStaticPaths } from "../_index";

export { GET } from "../../../astro/stuffMedia";

export async function avatarPaths() {
  const baseStuff = await api.baseStuff();
  const paths = [];

  for (const [info, params] of Object.values(baseStuff)) {
    if (info.type !== StuffType.PlayerAvatar) continue;

    const avatar = params as PlayerAvatarParams;
    const url =
      avatar["player_avatar.image.gfx2"] ?? avatar["player_avatar.image.gfx"];

    // TODO: investigate non-https resources
    if (url === undefined || !url.startsWith("https://")) continue;

    paths.push({
      params: { name: info.name },
      props: { url } satisfies StuffMediaProps,
    });
  }

  return paths;
}

export const getStaticPaths = mixStaticPaths(_getStaticPaths, avatarPaths);
