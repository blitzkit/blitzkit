import { AugmentNodeType } from "@blitzkit/protos";
import type { UpgradeProgressionXmlNode } from "../types/upgradeProgressionXml";

export const AUGMENT_NODE_TYPES: Record<
  UpgradeProgressionXmlNode["nodeType"],
  AugmentNodeType
> = {
  NODETYPE_COMMON: AugmentNodeType.AUGMENT_NODE_TYPE_COMMON,
  NODETYPE_MECHANIC: AugmentNodeType.AUGMENT_NODE_TYPE_MECHANIC,
  NODETYPE_ALTERNATIVE_MECHANIC: AugmentNodeType.AUGMENT_NODE_TYPE_ALTERNATIVE,
};
