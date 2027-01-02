import {
  type AvailableNationsYaml,
  type CombatRolesYaml,
  CommonItemKind,
  commonItemsListPath,
  type ConsumablesCommon,
  createGameDefinitions,
  listCommonItemPaths,
  parseGameVersionFile,
  type ProvisionsCommon,
  readCommonItems,
  type SquadBattleTypeStylesYaml,
} from "@blitzkit/core";
import { GameDefinitions } from "@blitzkit/protos";
import type { AbstractVFS } from "@blitzkit/vfs";
import { AssetMangler } from "../../abstractions/assetMangler";
import {
  COMBAT_ROLES_PATH,
  NATIONS_PATH,
  SQUAD_BATTLE_TYPES_PATH,
  VERSION_PATH,
} from "../../config/wotbFiles";
import { GameStrings } from "../../core/gameStrings";

export class GameDefinitionsMangler extends AssetMangler<null> {
  name = "game";
  version = 1;

  protected async paths() {
    return [{ path: "definitions/game.pb", props: null }];
  }

  protected async inputs(_: null, vfs: AbstractVFS) {
    const consumables = await listCommonItemPaths(
      vfs,
      CommonItemKind.Consumables,
    );
    const provisions = await listCommonItemPaths(
      vfs,
      CommonItemKind.Provisions,
    );

    return new Set([
      VERSION_PATH,
      NATIONS_PATH,
      SQUAD_BATTLE_TYPES_PATH,
      COMBAT_ROLES_PATH,
      commonItemsListPath(CommonItemKind.Consumables),
      ...consumables,
      commonItemsListPath(CommonItemKind.Provisions),
      ...provisions,
      ...GameStrings.paths(),
    ]);
  }

  protected async output(_: null, vfs: AbstractVFS) {
    const strings = await GameStrings.read(vfs);
    const versionTxt = await vfs.text(VERSION_PATH);

    const version = parseGameVersionFile(versionTxt);
    const nations = await vfs.yaml<AvailableNationsYaml>(NATIONS_PATH);
    const squadBattleTypes = await vfs.yaml<SquadBattleTypeStylesYaml>(
      SQUAD_BATTLE_TYPES_PATH,
    );
    const combatRoles = await vfs.yaml<CombatRolesYaml>(COMBAT_ROLES_PATH);
    const consumables = await readCommonItems<ConsumablesCommon>(
      vfs,
      CommonItemKind.Consumables,
    );
    const provisions = await readCommonItems<ProvisionsCommon>(
      vfs,
      CommonItemKind.Provisions,
    );

    const definitions = createGameDefinitions(
      {
        version,
        nations,
        squadBattleTypes,
        combatRoles,
        consumables,
        provisions,
      },
      (name) => strings.get(name),
    );

    return GameDefinitions.encode(definitions).finish();
  }
}
