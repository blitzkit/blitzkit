// Data/regions_publish.yaml
export interface RegionsPublishYaml {
  Common: RegionsPublishCommon;
  // Keyed by region, like Europe
  Regions: Record<string, RegionsPublishRegion>;
}

export interface RegionsPublishCommon {
  smartDlcUrls: string[];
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
