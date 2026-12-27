import { createDefaultEnvironment, type TankEnvironment } from "@blitzkit/core";
import type { ShellDefinition, TankDefinition } from "@blitzkit/protos";
import { Soapstone } from "soapstone";
import type { Vector3 } from "three";
import { api } from "../api/dynamic";
import type { NameableArmorLayer } from "../hooks/useArmorLayerName";
import { createTankState } from "../tankopedia/createTankState";
import type { DuelMembers } from "../types/duelMembers";
import { DuelSide } from "../types/duelSide";
import type { ModuleKind } from "../types/modules";
import { type ArmorType, TankArmorLayer } from "../types/tankArmor";
import { App } from "./app";
import { TankopediaSandboxTab } from "./tankopediaPersistent/constants";

export interface ShotLayerBase {
  index: number;
  thickness: number;
  point: Vector3;
  surfaceNormal: Vector3;
  status: "blocked" | "penetration" | "ricochet";
}

interface ShotLayerExternal extends ShotLayerBase, NameableArmorLayer {
  type: ArmorType.Module;
  module: ModuleKind;
}

export interface ShotLayerNonExternal
  extends ShotLayerBase, NameableArmorLayer {
  type: Exclude<ArmorType, ArmorType.Module>;
  angle: number;
  thicknessAngled: number;
}

export interface ShotLayerGap extends NameableArmorLayer {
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

export enum TankopediaRelativeAgainst {
  ClassAndTier,
  Tier,
  All,
}

interface LoaderState<Type> {
  requested: Type;
  loaded: Type;
}

export interface HighlightArmor extends NameableArmorLayer {
  type: ArmorType;
  name: string;
  point: Vector3;
  color: string;
  editingPlate: boolean;
  // internal modules don't have one
  thickness?: number;
}

interface Tankopedia {
  disturbed: boolean;
  revealed: boolean;
  showControls: boolean;
  animate: boolean;
  armorLayers: Record<TankArmorLayer, boolean>;
  // every kind of module the protagonist has, published by the armor scene
  // since the modules model only loads inside the canvas
  moduleKinds: ModuleKind[];

  members: DuelMembers;
  environment: TankEnvironment;

  relative_against: TankopediaRelativeAgainst;

  loaders: {
    tab: LoaderState<TankopediaSandboxTab>;
    model: LoaderState<boolean>;
    skin: LoaderState<number | undefined>;
    attachment: LoaderState<number | undefined>;
    // a tiling camouflage, unlike the skins and attachments that load models
    camouflage: LoaderState<number | undefined>;
  };

  shot?: Shot;
  highlightArmor?: HighlightArmor;

  editStatic: boolean;

  customShell?: ShellDefinition;
}

const skills = await api.skills();

// TODO: move Soapstone's use and useDeferred onto useSyncExternalStore, which
// fixes stale slicers and tearing. Slicers that return new objects would loop.
export const Tankopedia = new Soapstone<Tankopedia, TankDefinition>((tank) => ({
  disturbed: false,
  revealed: false,
  showControls: false,
  animate: true,

  armorLayers: {
    [TankArmorLayer.Primary]: true,
    [TankArmorLayer.Spaced]: true,
    [TankArmorLayer.Module]: true,
  },
  moduleKinds: [],

  members: {
    [DuelSide.Protagonist]: createTankState(tank),
    [DuelSide.Antagonist]: createTankState(tank),
  },
  environment: createDefaultEnvironment(skills),

  relative_against: TankopediaRelativeAgainst.ClassAndTier,

  loaders: {
    tab: {
      requested: TankopediaSandboxTab.Model,
      loaded: TankopediaSandboxTab.Model,
    },
    model: { requested: App.state.autoLoadModels, loaded: false },
    skin: { requested: undefined, loaded: undefined },
    attachment: { requested: undefined, loaded: undefined },
    camouflage: { requested: undefined, loaded: undefined },
  },

  editStatic: false,
}));
