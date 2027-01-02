import {
  CommonItemKind,
  type ProvisionsCommon,
  createProvision,
  type ItemDefinitionContext,
} from "@blitzkit/core";
import { ProvisionDefinitions } from "@blitzkit/protos";
import { CommonItemsMangler } from "./commonItems";

export class ProvisionsMangler extends CommonItemsMangler<ProvisionsCommon> {
  name = "provisions";
  version = 1;
  protected kind = CommonItemKind.Provisions;

  protected encode(items: ProvisionsCommon, context: ItemDefinitionContext) {
    const definitions = ProvisionDefinitions.create();

    for (const [key, item] of Object.entries(items)) {
      definitions.provisions[item.id] = createProvision(key, item, context);
    }

    return ProvisionDefinitions.encode(definitions).finish();
  }
}
