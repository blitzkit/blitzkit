import {
  TankClass,
  type CamouflageDefinitions,
  type CamouflageInvisibility,
} from "@blitzkit/protos";

function classInvisibility(
  invisibility: CamouflageInvisibility,
  tankClass: TankClass,
) {
  switch (tankClass) {
    case TankClass.TANK_CLASS_LIGHT:
      return invisibility.light_tank;

    case TankClass.TANK_CLASS_MEDIUM:
      return invisibility.medium_tank;

    case TankClass.TANK_CLASS_HEAVY:
      return invisibility.heavy_tank;

    case TankClass.TANK_CLASS_TANK_DESTROYER:
      return invisibility.tank_destroyer;
  }

  throw new Error(`Unknown tank class ${tankClass}`);
}

/**
 * The camouflage bonus a camouflage of a category gives a class, from the
 * `invisibility` categories of camouflages.xml
 */
export function camouflageInvisibility(
  definitions: CamouflageDefinitions,
  category: string,
  tankClass: TankClass,
) {
  if (!(category in definitions.invisibility)) {
    throw new Error(`Unknown camouflage category ${category}`);
  }

  return classInvisibility(definitions.invisibility[category], tankClass);
}
