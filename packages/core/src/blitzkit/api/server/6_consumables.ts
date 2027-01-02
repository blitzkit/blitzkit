import { createConsumable } from "@blitzkit/core";
import { ConsumableDefinitions } from "@blitzkit/protos";
import { Cache } from "../cache";
import { ServerBlitzKitAPI5 } from "./5_equipments";

export abstract class ServerBlitzKitAPI6 extends ServerBlitzKitAPI5 {
  @Cache()
  async consumables() {
    const definitions = ConsumableDefinitions.create();
    const context = {
      tankIds: new Map(Object.entries(this.tankStringIdMap)),
      getString: (name: string) => this.getString(name),
    };

    for (const [key, item] of Object.entries(this.consumablesCommon)) {
      definitions.consumables[item.id] = createConsumable(key, item, context);
    }

    return definitions;
  }
}
