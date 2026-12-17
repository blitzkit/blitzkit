import { StuffType, type ProfileBackgroundParams } from "@blitzkit/core";
import { api } from "../../../../api/dynamic";
import { mixStaticPaths } from "../../../../astro/mixStaticPaths";
import type { StuffMediaProps } from "../../../../astro/stuffMedia";
import { getStaticPaths as _getStaticPaths } from "../../_index";

export { GET } from "../../../../astro/stuffMedia";

// The whole background shown on a player's profile
export async function fullBackgroundPaths() {
  const baseStuff = await api.baseStuff();
  const paths = [];

  for (const [info, params] of Object.values(baseStuff)) {
    if (info.type !== StuffType.ProfileBackground) continue;

    const background = params as ProfileBackgroundParams;
    const url =
      background["profile_background.backgroundFullScreen.gfx2"] ??
      background["profile_background.backgroundFullScreen.gfx"];

    // Some point at images bundled with the client instead
    if (url === undefined || !url.startsWith("https://")) continue;

    paths.push({
      params: { name: info.name },
      props: { url } satisfies StuffMediaProps,
    });
  }

  return paths;
}

export const getStaticPaths = mixStaticPaths(
  _getStaticPaths,
  fullBackgroundPaths,
);
