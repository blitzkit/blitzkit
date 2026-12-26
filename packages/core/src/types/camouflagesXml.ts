// Data/XML/item_defs/vehicles/common/camouflages.xml

export interface CamouflagesXml {
  nextAvailableId: number;
  nextAvailableIdForDynamicContent: number;
  camouflages: Record<string, CamouflagesXmlEntry>;
  groups: Record<string, CamouflagesXmlGroup>;
  invisibility: {
    categories: Record<string, CamouflagesXmlInvisibility>;
  };
}

export interface CamouflagesXmlEntry {
  id: number;
  userString: string;
  description: string;
  category: string;
  group: string;
  // seasons separated by spaces, like "desert summer winter"
  kind: string;
  notInShop: boolean;
  unlockCostCategory?: string;
  vehicleFilter: CamouflagesVehicleFilter;
  script: string[] | string;
  icon?: string;
  isSkinNumberAllowed?: boolean;
  unlockPremium?: string;
  unlockQuest?: string;
  unlockClanLevel?: number;
  unlockShopBundle?: string;
  unlockTankRank?: number;
  urlImage?: string;
  urlImage2x?: string;
  voiceoverId?: number;
  // stages separated by spaces
  unlockEventStages?: string;
}

export interface CamouflagesVehicleFilter {
  include?: CamouflagesVehicleFilterEntry | CamouflagesVehicleFilterEntry[];
  exclude?: CamouflagesVehicleFilterEntry | CamouflagesVehicleFilterEntry[];
}

export interface CamouflagesVehicleFilterEntry {
  // nations separated by spaces
  nations?: string;
  vehicle?: CamouflagesVehicleFilterVehicle;
  engine?: { tags?: string };
}

export interface CamouflagesVehicleFilterVehicle {
  // `nation:tankKey`s separated by spaces, or repeated
  name?: string | string[];
  // tags separated by spaces
  tags?: string;
  // matched against the gun's tags
  extendedTags?: string;
  // 0 is no limit
  minLevel?: number;
  maxLevel?: number;
}

export interface CamouflagesXmlGroup {
  userString: string;
  rarity: number;
}

export interface CamouflagesXmlInvisibility {
  lightTank: number;
  mediumTank: number;
  heavyTank: number;
  "AT-SPG": number;
}
