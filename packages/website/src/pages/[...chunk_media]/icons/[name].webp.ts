import {
  hasSprite,
  PRICE_RESOURCE_TYPES,
  resolveResourceIcon,
  ResourceIconSource,
  type ResourceIcon,
} from "@blitzkit/core";
import type { APIContext } from "astro";
import { api } from "../../../api/dynamic";
import { mixStaticPaths } from "../../../astro/mixStaticPaths";
import { stuffMediaResponse } from "../../../astro/stuffMediaResponse";
import { readStyleSprite } from "../../../core/blitz/readSprite";
import { vfs } from "../../../core/blitzkit/vfs";
import { getStaticPaths as _getStaticPaths } from "../_index";

interface ResourceIconProps {
  icon: ResourceIcon;
}

export const getStaticPaths = mixStaticPaths(_getStaticPaths, async () => {
  const baseStuff = await api.baseStuff();
  const stuff = new Map(
    Object.values(baseStuff).map(([info]) => [info.name, info]),
  );
  const keys = new Set([...PRICE_RESOURCE_TYPES, ...stuff.keys()]);
  const paths = [];

  for (const name of keys) {
    const icon = await resolveResourceIcon(name, stuff, vfs);

    if (icon === null) continue;

    // A few old items name sprites the client doesn't ship, like
    // Boosters/boster_credit; the game draws nothing for them
    if (
      icon.source === ResourceIconSource.Sprite &&
      !(await hasSprite(icon.sprite, vfs))
    ) {
      continue;
    }

    paths.push({
      params: { name },
      props: { icon } satisfies ResourceIconProps,
    });
  }

  return paths;
});

export async function GET({ props }: APIContext<ResourceIconProps>) {
  const { icon } = props;

  switch (icon.source) {
    case ResourceIconSource.Url: {
      return await stuffMediaResponse(icon.urlGfx2 ?? icon.url);
    }

    case ResourceIconSource.Sprite: {
      const sprite = await readStyleSprite(icon.sprite);

      return new Response(sprite);
    }
  }
}
