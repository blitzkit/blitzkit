import type { Strings } from "@blitzkit/i18n";
import {
  AvatarDefinitions,
  BackgroundDefinitions,
  CamouflageDefinitions,
  ConsumableDefinitions,
  DescriptionDefinitions,
  EquipmentDefinitions,
  GameDefinitions,
  MapDefinitions,
  ModelDefinitions,
  ProvisionDefinitions,
  SkillDefinitions,
  TankDefinitions,
  TechTreeDefinitions,
} from "@blitzkit/protos";
import type { BaseStuff } from "../../blitz/baseStuff";
import type { BlitzScripts } from "../../types/blitzScripts";

// TODO: remove the "definitions" suffix from these
export abstract class AbstractBlitzKitAPI {
  abstract skills(): Promise<SkillDefinitions>;
  abstract provisions(): Promise<ProvisionDefinitions>;
  abstract consumables(): Promise<ConsumableDefinitions>;
  abstract equipment(): Promise<EquipmentDefinitions>;
  abstract maps(): Promise<MapDefinitions>;
  abstract models(): Promise<ModelDefinitions>;
  abstract camouflages(): Promise<CamouflageDefinitions>;
  abstract tanks(): Promise<TankDefinitions>;
  abstract game(): Promise<GameDefinitions>;
  abstract avatars(): Promise<AvatarDefinitions>;
  abstract backgrounds(): Promise<BackgroundDefinitions>;
  abstract descriptions(): Promise<DescriptionDefinitions>;
  abstract techTree(): Promise<TechTreeDefinitions>;
  abstract scripts(): Promise<BlitzScripts>;

  abstract baseStuff(): Promise<BaseStuff>;
  abstract strings(locale: string): Promise<Strings>;
}
