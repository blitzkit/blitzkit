import { alias } from "@blitzkit/core";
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
import { fetchPB } from "../../api";
import { fetchJSON } from "../../api/fetchJSON";
import type { BaseStuff } from "../../blitz/baseStuff";
import type { BlitzScripts } from "../../types/blitzScripts";
import { AbstractBlitzKitAPI } from "./abstract";
import { Cache } from "./cache";

export class ClientBlitzKitAPI extends AbstractBlitzKitAPI {
  @Cache()
  game() {
    return fetchPB(alias("api", "definitions/game.pb"), GameDefinitions);
  }

  @Cache()
  consumables() {
    return fetchPB(
      alias("api", "definitions/consumables.pb"),
      ConsumableDefinitions,
    );
  }

  @Cache()
  tanks() {
    return fetchPB(alias("api", "definitions/tanks.pb"), TankDefinitions);
  }

  @Cache()
  camouflages() {
    return fetchPB(
      alias("api", "definitions/camouflage.pb"),
      CamouflageDefinitions,
    );
  }

  @Cache()
  provisions() {
    return fetchPB(
      alias("api", "definitions/provisions.pb"),
      ProvisionDefinitions,
    );
  }

  @Cache()
  models() {
    return fetchPB(alias("api", "definitions/models.pb"), ModelDefinitions);
  }

  @Cache()
  skills() {
    return fetchPB(alias("api", "definitions/skills.pb"), SkillDefinitions);
  }

  @Cache()
  equipment() {
    return fetchPB(
      alias("api", "definitions/equipment.pb"),
      EquipmentDefinitions,
    );
  }

  @Cache()
  avatars() {
    return fetchPB(alias("api", "definitions/avatars.pb"), AvatarDefinitions);
  }

  @Cache()
  backgrounds() {
    return fetchPB(
      alias("api", "definitions/backgrounds.pb"),
      BackgroundDefinitions,
    );
  }

  @Cache()
  maps() {
    return fetchPB(alias("api", "definitions/maps.pb"), MapDefinitions);
  }

  @Cache()
  techTree() {
    return fetchPB(
      alias("api", "definitions/tech-tree.pb"),
      TechTreeDefinitions,
    );
  }

  @Cache()
  scripts() {
    return fetchJSON<BlitzScripts>(alias("api", "definitions/scripts.json"));
  }

  baseStuff() {
    return Promise.reject<BaseStuff>(
      new Error("Base stuff is unimplemented on the client"),
    );
  }

  strings(locale: string) {
    return fetchJSON<Strings>(alias("api", `strings/${locale}.json`));
  }

  @Cache()
  descriptions() {
    return fetchPB(
      alias("api", "definitions/descriptions.pb"),
      DescriptionDefinitions,
    );
  }
}
