import type { CombatRolesYaml } from "@blitzkit/core";
import type { APIContext, GetStaticPathsItem } from "astro";
import { mixStaticPaths } from "../../../../astro/mixStaticPaths";
import {
  readPackedSprite,
  type PackedSpriteProps,
} from "../../../../core/blitz/readSprite";
import { vfs } from "../../../../core/blitzkit/vfs";
import { getStaticPaths as _getStaticPaths } from "../../_index";

const ROOT = "Data/Gfx/Lobby/icons/tank-roles";

const roles = await vfs.yaml<CombatRolesYaml>(
  "Data/XML/item_defs/vehicles/common/combat_roles.yaml",
);

export const getStaticPaths = mixStaticPaths(_getStaticPaths, async () => {
  const paths: GetStaticPathsItem[] = [];

  for (const key in roles) {
    const role = roles[key];

    if (!("overlay_background" in role)) continue;

    paths.push({
      params: { id: `${role.id}` },
      props: { packed: `${ROOT}/icon_${key}_l_white@2x.packed.webp` },
    });
  }

  return paths;
});

export async function GET({ props }: APIContext<PackedSpriteProps>) {
  return new Response(await readPackedSprite(props.packed));
}
