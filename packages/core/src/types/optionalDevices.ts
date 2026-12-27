import type { BlitzEffectScript } from "./blitzEffectScript";
import type { DisplayParams } from "./displayParams";

export interface OptionalDevices {
  [key: string]: {
    id: number;
    userString: string;
    description: string;
    icon: string;
    script: BlitzEffectScript;
    display_params?: DisplayParams;
  };
}
