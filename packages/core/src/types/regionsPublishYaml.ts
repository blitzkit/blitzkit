// Data/regions_publish.yaml
export interface RegionsPublishYaml {
  Common: RegionsPublishCommon;
  // Keyed by region, like Europe
  Regions: Record<string, RegionsPublishRegion>;
}

export interface RegionsPublishCommon {
  // Packs and the strings that come with them
  smartDlcUrls: string[];
  // The s<version>_<patch>.yaml files that name them
  smartDlcDynamicContentConfigsUrls: string[];
  // Strings that aren't tied to a version, by language
  additionalLocalizationBaseUrl: string;
}

export interface RegionsPublishRegion {
  wgnwn: string;
  clientIds: RegionsPublishClientIds;
  hosts: Record<string, RegionsPublishHost>;
}

export interface RegionsPublishClientIds {
  win_steam: string;
}

export interface RegionsPublishHost {
  // host:port
  url: string;
}
