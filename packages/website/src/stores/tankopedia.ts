import { createDefaultEnvironment, type TankEnvironment } from "@blitzkit/core";
import type { ShellDefinition, TankDefinition } from "@blitzkit/protos";
import { Soapstone } from "soapstone";
import type { Vector3 } from "three";
import { api } from "../api/dynamic";
import type { ArmorType } from "../components/SpacedArmorScene";
import type { ExternalModuleVariant } from "../components/SpacedArmorSceneComponent";
import { SKIN_NUMBER } from "../config/skinNumber";
import { createTankState } from "../tankopedia/createTankState";
import type { TankState } from "../tankopedia/tankState";
import { App } from "./app";
import { TankopediaDisplay } from "./tankopediaPersistent/constants";

export interface ShotLayerBase {
  index: number;
  thickness: number;
  point: Vector3;
  surfaceNormal: Vector3;
  status: "blocked" | "penetration" | "ricochet";
}

interface ShotLayerExternal extends ShotLayerBase {
  type: ArmorType.External;
  variant: ExternalModuleVariant;
}

export interface ShotLayerNonExternal extends ShotLayerBase {
  type: Exclude<ArmorType, ArmorType.External>;
  angle: number;
  thicknessAngled: number;
}

export interface ShotLayerGap {
  type: null;
  status: "penetration" | "blocked";
  distance: number;
}

export type ShotLayer = ShotLayerExternal | ShotLayerNonExternal | ShotLayerGap;

export type Shot = {
  containsGaps: boolean;
  damage: number;
  splashRadius?: number;
  penetrationChance?: number;

  in: {
    surfaceNormal: Vector3;
    status: ShotStatus;
    layers: ShotLayer[];
  };
  out?: {
    surfaceNormal: Vector3;
    status: ShotStatus;
    layers: ShotLayer[];
  };
};

export type ShotStatus = "penetration" | "blocked" | "ricochet" | "splash";

export type ArmorPiercingLayer =
  | {
      distance: number;
      nominal: number;
      angled: number;
      ricochet: boolean;
      type: "core" | "spaced" | "external";
    }
  | {
      type: "gap";
      gap: number;
    };

export enum TankopediaRelativeAgainst {
  ClassAndTier,
  Tier,
  All,
}

interface LoaderState<Type> {
  requested: Type;
  loaded: Type;
}

type HighlightArmor = {
  editingPlate: boolean;
  name: string;
  point: Vector3;
  thickness: number;
  color: string;
} & (
  | {
      type: ArmorType.Primary | ArmorType.Spaced;
      thicknessAngled: number;
      angle: number;
    }
  | { type: ArmorType.External }
);

interface Tankopedia {
  disturbed: boolean;
  revealed: boolean;
  showControls: boolean;
  animate: boolean;
  showPrimaryArmor: boolean;
  showSpacedArmor: boolean;
  showExternalModules: boolean;

  protagonist: TankState;
  antagonist: TankState;
  environment: TankEnvironment;

  relative_against: TankopediaRelativeAgainst;

  loaders: {
    display: LoaderState<TankopediaDisplay>;
    model: LoaderState<boolean>;
    skin: LoaderState<number | undefined>;
    attachment: LoaderState<number | undefined>;
  };

  shot?: Shot;
  highlightArmor?: HighlightArmor;
  // a tiling camouflage, unlike the skins and attachments that load models
  camouflage?: number;
  skinNumber: string;

  editStatic: boolean;

  customShell?: ShellDefinition;
}

const skills = await api.skills();

export const Tankopedia = new Soapstone<Tankopedia, TankDefinition>((tank) => ({
  disturbed: false,
  revealed: false,
  showControls: false,
  animate: true,
  showPrimaryArmor: true,
  showSpacedArmor: true,
  showExternalModules: true,

  protagonist: createTankState(tank),
  antagonist: createTankState(tank),
  environment: createDefaultEnvironment(skills),

  relative_against: TankopediaRelativeAgainst.ClassAndTier,

  loaders: {
    display: {
      requested: TankopediaDisplay.Model,
      loaded: TankopediaDisplay.Model,
    },
    model: { requested: App.state.autoLoadModels, loaded: false },
    skin: { requested: undefined, loaded: undefined },
    attachment: { requested: undefined, loaded: undefined },
  },

  skinNumber: SKIN_NUMBER,

  editStatic: false,
}));
