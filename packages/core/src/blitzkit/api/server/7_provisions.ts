import { createProvision } from "@blitzkit/core";
import { ProvisionDefinitions } from "@blitzkit/protos";
import { Cache } from "../cache";
import { ServerBlitzKitAPI6 } from "./6_consumables";

export abstract class ServerBlitzKitAPI7 extends ServerBlitzKitAPI6 {
  @Cache()
  async provisions() {
    const definitions = ProvisionDefinitions.create();
    const context = {
      tankIds: new Map(Object.entries(this.tankStringIdMap)),
      getString: (name: string) => this.getString(name),
    };

    for (const [key, item] of Object.entries(this.provisionsCommon)) {
      definitions.provisions[item.id] = createProvision(key, item, context);
    }

    return definitions;
  }
}
