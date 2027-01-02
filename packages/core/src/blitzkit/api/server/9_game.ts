import {
  type AvailableNationsYaml,
  createGameDefinitions,
} from "@blitzkit/core";
import { Cache } from "../cache";
import { ServerBlitzKitAPI8 } from "./8_skills";

export abstract class ServerBlitzKitAPI9 extends ServerBlitzKitAPI8 {
  @Cache()
  async game() {
    const nations = await this.vfs.yaml<AvailableNationsYaml>(
      "Data/available_nations.yaml",
    );
    const definitions = createGameDefinitions(
      {
        version: this.version!,
        nations,
        squadBattleTypes: this.squadBattleTypeStyles!,
        combatRoles: this.combatRoles!,
        consumables: this.consumablesCommon,
        provisions: this.provisionsCommon,
      },
      (name) => this.getString(name),
    );

    return definitions;
  }
}
