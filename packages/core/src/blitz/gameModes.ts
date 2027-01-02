import type { SquadBattleTypeStylesYaml } from "../types/squadBattleTypeStylesYaml";

// Like `eGameMode.regular -> "battleType/regular"`
const GAME_MODE_PATTERN = /eGameMode\.(\w+) -> "(battleType\/([a-zA-Z]+))"/g;

// Like `eGameMode.regular -> "~res:/Gfx/UI/Hangar/GameTypes/battle-type_regular"`
const GAME_MODE_ICON_PATTERN =
  /eGameMode\.([a-zA-Z]+) -> "~res:\/Gfx\/UI\/Hangar\/GameTypes\/battle-type_([^"]+)"/g;

function bindings(styles: SquadBattleTypeStylesYaml) {
  return styles.Prototypes[0].components.UIDataLocalBindingsComponent
    .data[1][2];
}

export function listGameModes(squadBattleTypes: SquadBattleTypeStylesYaml) {
  return [...bindings(squadBattleTypes).matchAll(GAME_MODE_PATTERN)].map(
    ([, id, string, name]) => ({ id, string, name }),
  );
}

// The ID of every game mode by the names tanks' combat roles use, in lowercase
export function createGameModeIds(
  squadBattleTypes: SquadBattleTypeStylesYaml,
  gameTypes: SquadBattleTypeStylesYaml,
) {
  const ids = new Map(
    listGameModes(squadBattleTypes).map(({ id, name }) => [
      name.toLowerCase(),
      id,
    ]),
  );

  for (const [, alias, icon] of bindings(gameTypes).matchAll(
    GAME_MODE_ICON_PATTERN,
  )) {
    const name = icon.toLowerCase();

    if (ids.has(name)) ids.set(alias.toLowerCase(), ids.get(name)!);
  }

  return ids;
}
