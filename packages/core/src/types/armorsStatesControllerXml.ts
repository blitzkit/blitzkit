// Data/XML/item_defs/vehicles/<nation>/<tank>.xml `extras.armorsStatesController`,
// parsed with attributes, see `AbstractVFS.xmlWithAttributes`

export interface ArmorsStatesControllerXml {
  state: ArmorsStatesControllerXmlState | ArmorsStatesControllerXmlState[];
}

export interface ArmorsStatesControllerXmlState {
  id: number;
  // `part.armor_NN`, space separated
  armors: string;
  type: string;
  enabled?: boolean;
  activateCondition?: {
    healthActivateCondition?: ArmorsStatesControllerXmlHealthActivateCondition;
  };
  factorsModifiers: "";
  default?: "";
}

export interface ArmorsStatesControllerXmlHealthActivateCondition {
  "#text": number;
  // `more` or `less`
  "@_op": string;
}
