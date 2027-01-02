import {
  CommonItemKind,
  type ConsumablesCommon,
  createConsumable,
  type ItemDefinitionContext,
} from "@blitzkit/core";
import { ConsumableDefinitions } from "@blitzkit/protos";
import { CommonItemsMangler } from "./commonItems";

export class ConsumablesMangler extends CommonItemsMangler<ConsumablesCommon> {
  name = "consumables";
  version = 1;
  protected kind = CommonItemKind.Consumables;

  protected encode(items: ConsumablesCommon, context: ItemDefinitionContext) {
    const definitions = ConsumableDefinitions.create();

    for (const [key, item] of Object.entries(items)) {
      definitions.consumables[item.id] = createConsumable(key, item, context);
    }

    return ConsumableDefinitions.encode(definitions).finish();
  }
}
