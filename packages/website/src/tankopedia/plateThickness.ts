import { nameToArmorId } from "../core/blitzkit/nameToArmorId";
import type { TankModels } from "./resolveTankModels";

export enum PlateKind {
  Hull,
  Turret,
  GunArmor,
  Gun,
  Track,
}

export function resolvePlateKind(name: string) {
  if (name.startsWith("hull_")) return PlateKind.Hull;

  if (name.startsWith("turret_")) return PlateKind.Turret;

  if (name.startsWith("gun_") && name.includes("_armor_")) {
    return PlateKind.GunArmor;
  }

  if (name.startsWith("gun_")) return PlateKind.Gun;

  if (name.startsWith("chassis_")) return PlateKind.Track;

  throw new Error(`Unknown armor plate ${name}`);
}

export function getPlateThickness(models: TankModels, name: string) {
  switch (resolvePlateKind(name)) {
    case PlateKind.Hull:
      return models.tank.armor!.thickness[nameToArmorId(name)];

    case PlateKind.Turret:
      return models.turret.armor!.thickness[nameToArmorId(name)];

    case PlateKind.GunArmor:
      return models.gun.armor!.thickness[nameToArmorId(name)];

    case PlateKind.Gun:
      return models.gun.thickness;

    case PlateKind.Track:
      return models.track.thickness;
  }
}

export function setPlateThickness(
  models: TankModels,
  name: string,
  value: number,
) {
  switch (resolvePlateKind(name)) {
    case PlateKind.Hull:
      models.tank.armor!.thickness[nameToArmorId(name)] = value;

      break;

    case PlateKind.Turret:
      models.turret.armor!.thickness[nameToArmorId(name)] = value;

      break;

    case PlateKind.GunArmor:
      models.gun.armor!.thickness[nameToArmorId(name)] = value;

      break;

    case PlateKind.Gun:
      models.gun.thickness = value;

      break;

    case PlateKind.Track:
      models.track.thickness = value;

      break;
  }
}
