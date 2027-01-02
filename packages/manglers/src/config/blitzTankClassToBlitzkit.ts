import { BlitzTankClass } from "@blitzkit/core";
import { TankClass } from "@blitzkit/protos";

export const BLITZ_TANK_CLASS_TO_BLITZKIT: Record<BlitzTankClass, TankClass> = {
  lightTank: TankClass.TANK_CLASS_LIGHT,
  "AT-SPG": TankClass.TANK_CLASS_TANK_DESTROYER,
  heavyTank: TankClass.TANK_CLASS_HEAVY,
  mediumTank: TankClass.TANK_CLASS_MEDIUM,
};
