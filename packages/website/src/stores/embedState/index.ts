import { Soapstone } from "soapstone";
import type { Color } from "../../ui/color";
import type { Radius, Space, SpaceWithout0, Weight } from "../../types/styles";
import { type EmbedConfigItemType, EmbedItemType } from "./constants";

export type ExtractEmbedConfigTypes<Config extends EmbedConfig> = {
  [Key in keyof Config]: ({
    type: Config[Key]["type"];
  } & EmbedConfigItem)["default"];
};

export type EmbedConfig = {
  width: EmbedConfigItemType<EmbedItemType.Slider>;
  height: EmbedConfigItemType<EmbedItemType.Slider>;
} & Record<string, EmbedConfigItem>;

export type EmbedConfigItem = (
  | {
      type: EmbedItemType.Slider;
      default: number;
      min: number;
      max: number;
    }
  | {
      type: EmbedItemType.Boolean;
      default: boolean;
    }
  | {
      type: EmbedItemType.String;
      default: string;
    }
  | {
      type: EmbedItemType.Radius;
      default: Radius;
    }
  | {
      type: EmbedItemType.Size;
      default: Space;
    }
  | {
      type: EmbedItemType.SizeWithout0;
      default: SpaceWithout0;
    }
  | {
      type: EmbedItemType.Color;
      default: string;
    }
  | {
      type: EmbedItemType.RichText;
      default: {
        color: string;
        size: SpaceWithout0;
        weight: Weight;
      };
    }
  | {
      type: EmbedItemType.Enum;
      default: string;
      options: {
        value: string;
        locales: Record<string, string>;
      }[];
    }
) & {
  pad?: boolean;
};

export type EmbedStateStore = Record<string, EmbedConfigItem["default"]>;

export const EmbedState = new Soapstone<EmbedStateStore, EmbedStateStore>(
  (data) => data,
);
