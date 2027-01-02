import {
  GameDefinitions,
  GameModeRole,
  type I18nString,
} from "@blitzkit/protos";
import type { AvailableNationsYaml } from "../types/availableNationsYaml";
import type { CombatRolesYaml } from "../types/combatRolesYaml";
import type { ConsumablesCommon } from "../types/consumablesCommon";
import type { ProvisionsCommon } from "../types/provisionsCommon";
import type { SquadBattleTypeStylesYaml } from "../types/squadBattleTypeStylesYaml";
import type { VersionTxt } from "../types/versionTxt";
import { listGameModes } from "./gameModes";

export interface GameDefinitionsSource {
  version: VersionTxt;
  nations: AvailableNationsYaml;
  squadBattleTypes: SquadBattleTypeStylesYaml;
  combatRoles: CombatRolesYaml;
  consumables: ConsumablesCommon;
  provisions: ProvisionsCommon;
}

export function createGameDefinitions(
  source: GameDefinitionsSource,
  getString: (name: string) => I18nString,
) {
  const definitions = GameDefinitions.create({
    version: source.version.build,
    nations: source.nations.available_nations,
  });

  for (const { id, string } of listGameModes(source.squadBattleTypes)) {
    definitions.gameModes[id] = { name: getString(string) };
  }

  for (const combatRole of Object.values(source.combatRoles)) {
    const role = GameModeRole.create();

    for (const ability of combatRole.default_abilities) {
      if (ability in source.consumables) {
        role.consumables.push(source.consumables[ability].id);
      } else if (ability in source.provisions) {
        role.provisions.push(source.provisions[ability].id);
      } else {
        throw new Error(`Unknown ability ${ability}`);
      }
    }

    definitions.roles[combatRole.id] = role;
  }

  return definitions;
}
