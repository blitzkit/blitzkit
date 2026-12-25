import type { SquadBattleTypeStylesYaml } from "@blitzkit/core";
import type { APIContext, GetStaticPathsItem } from "astro";
import { mixStaticPaths } from "../../../../astro/mixStaticPaths";
import {
  readPackedSprite,
  type PackedSpriteProps,
} from "../../../../core/blitz/readSprite";
import { vfs } from "../../../../core/blitzkit/vfs";
import { getStaticPaths as _getStaticPaths } from "../../_index";

export const getStaticPaths = mixStaticPaths(_getStaticPaths, async () => {
  const paths: GetStaticPathsItem[] = [];

  const gameTypeSelectorStyles = await vfs.yaml<SquadBattleTypeStylesYaml>(
    `Data/UI/Screens/Lobby/Hangar/GameTypeSelector.yaml`,
  );
  const squadBattleTypeStyles = await vfs.yaml<SquadBattleTypeStylesYaml>(
    `Data/UI/Screens3/Lobby/Hangar/Squad/SquadBattleType.yaml`,
  );
  const bannerMatches: { name: string; path: string }[] = [];

  for (const match of gameTypeSelectorStyles.Prototypes[0].components.UIDataLocalBindingsComponent.data[1][2].matchAll(
    /eGameMode\.(\w+) -> "(~res:[^"]+)"/g,
  )) {
    bannerMatches.push({ name: match[1], path: match[2] });
  }

  for (const match of squadBattleTypeStyles.Prototypes[0].components.UIDataLocalBindingsComponent.data[1][2].matchAll(
    /eGameMode\.(\w+) -> "battleType\/([a-zA-Z]+)"/g,
  )) {
    const id = match[1];
    const name = match[2];
    let path = bannerMatches.find(
      (bannerMatch) => bannerMatch.name.toLowerCase() === name.toLowerCase(),
    )?.path;

    if (path === undefined) {
      path = `~res:/Gfx/UI/Hangar/GameTypes/battle-type_${name.toLowerCase()}`;
    }

    paths.push({
      params: { id },
      props: { packed: `${path}.packed.webp` },
    });
  }

  return paths;
});

export async function GET({ props }: APIContext<PackedSpriteProps>) {
  return new Response(await readPackedSprite(props.packed));
}
