export interface VehicleDefinitionList {
  [key: string]: {
    id: number;
    userString: string;
    shortUserString?: string;
    description: string;
    price: number | { gold: ""; "#text": number };
    sellPrice?: { gold: ""; "#text": number };
    enrichmentPermanentCost: number;
    notInShop?: boolean;
    tags: string;
    level: number;
    combatRole?: Record<string, string>;
    gameplayTags?: string;
    configurationModes: string;
  };
}
