import { createTankDefinitions } from "@blitzkit/core";
import { Cache } from "../cache";
import { ServerBlitzKitAPI0 } from "./0";

export abstract class ServerBlitzKitAPI1 extends ServerBlitzKitAPI0 {
  @Cache()
  async tanks() {
    const definitions = await createTankDefinitions(
      this.vfs,
      {
        nations: this.nationsDir!,
        camouflages: this.camouflagesXml!.root,
        combatRoles: this.combatRoles!,
        squadBattleTypes: this.squadBattleTypeStyles!,
        gameTypes: this.gameTypeSelectorStyles!,
        tierEqualizer: this.tierEqualizer!,
        consumables: this.consumablesCommon,
        provisions: this.provisionsCommon,
      },
      (name) => this.getString(name),
    );

    return definitions;
  }
}
