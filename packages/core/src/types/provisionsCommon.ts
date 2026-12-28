import type { BlitzEffectScript } from "./blitzEffectScript";
import type { ConsumablesVehicleFilter } from "./consumablesVehicleFilter";
import type { DisplayParams } from "./displayParams";

export interface ProvisionsCommon {
  [key: string]: {
    id: number;
    userString?: string;
    description?: string;
    icon: string;
    category: string;
    tags: string;
    vehicleFilter?: {
      include: { vehicle: ConsumablesVehicleFilter; nations?: string };
      exclude?: { vehicle: ConsumablesVehicleFilter; nations?: string };
    };
    script: BlitzEffectScript;
    display_params?: DisplayParams;
  };
}
