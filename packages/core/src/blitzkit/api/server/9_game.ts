import {
  AvailableNationsYaml,
  type TanksPanelControl,
  type TanksPanelYaml,
} from "@blitzkit/core";

import { GameDefinitions } from "@blitzkit/protos";
import { Cache } from "../cache";
import { ServerBlitzKitAPI8 } from "./8_skills";

export abstract class ServerBlitzKitAPI9 extends ServerBlitzKitAPI8 {
  @Cache()
  async game() {
    const gameDefinitions = GameDefinitions.create();

    const consumableNativeNames: Record<string, number> = {};
    const provisionNativeNames: Record<string, number> = {};

    Object.entries(this.consumablesCommon).forEach(([key, consumable]) => {
      consumableNativeNames[key] = consumable.id;
    });

    Object.entries(this.provisionsCommon).forEach(([key, provision]) => {
      provisionNativeNames[key] = provision.id;
    });

    gameDefinitions.version = this.version!.build;
    gameDefinitions.nations = (
      await this.vfs.yaml<AvailableNationsYaml>("Data/available_nations.yaml")
    ).available_nations;

    for (const match of this.squadBattleTypeStyles!.Prototypes[0].components.UIDataLocalBindingsComponent.data[1][2].matchAll(
      /eGameMode\.(\w+) -> "(battleType\/([a-zA-Z]+))"/g,
    )) {
      const id = match[1];
      const name = this.getString(match[2]);

      gameDefinitions.gameModes[id] = {
        name,
      };
    }

    Object.entries(this.combatRoles!).forEach(([, value]) => {
      gameDefinitions.roles[value.id] = { provisions: [], consumables: [] };

      value.default_abilities.forEach((ability) => {
        if (ability in consumableNativeNames) {
          gameDefinitions.roles[value.id].consumables.push(
            consumableNativeNames[ability],
          );
        } else if (ability in provisionNativeNames) {
          gameDefinitions.roles[value.id].provisions.push(
            provisionNativeNames[ability],
          );
        } else throw new Error(`Unknown ability ${ability}`);
      });
    });

    const tanksPanel = await this.vfs.yaml<TanksPanelYaml>(
      "Data/UI/Screens3/Lobby/Hangar/TanksPanel/TanksPanel.yaml",
    );
    // releases up to 11.22 have no role filter
    const roleFilter = this.findTanksPanelControl(
      tanksPanel.Prototypes,
      "RoleFilter",
    );

    for (const button of roleFilter?.children ?? []) {
      const params = button.components?.UIDataParamsComponent;

      // The border around the buttons
      if (params === undefined) continue;

      const key: string = JSON.parse(params.args.role);

      gameDefinitions.gameplay_roles.push({
        id: this.combatRoles![key].id,
        name: this.getString(`tank_gameplay_role_name_${key}`),
        description: this.getString(`tank_gameplay_role_description_${key}`),
        recommendations: this.getString(
          `tank_gameplay_role_recommendation_${key}`,
        ),
      });
    }

    for (const tag of this.gameplayTags!) {
      gameDefinitions.gameplay_tags[tag] = this.getString(
        `tank_tag_name_${tag}`,
      );
    }

    return gameDefinitions;
  }

  private findTanksPanelControl(
    controls: TanksPanelControl[],
    name: string,
  ): TanksPanelControl | undefined {
    for (const control of controls) {
      if (control.name === name) return control;

      const child = this.findTanksPanelControl(control.children ?? [], name);

      if (child !== undefined) return child;
    }
  }
}
