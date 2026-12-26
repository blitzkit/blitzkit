import { TankClass } from "@blitzkit/protos";
import type { ComponentProps, ReactNode } from "react";
import { ClassIconHeavy } from "../ClassIconHeavy";
import { ClassIconLight } from "../ClassIconLight";
import { ClassIconMedium } from "../ClassIconMedium";
import { ClassIconTankDestroyer } from "../ClassIconTankDestroyer";

interface ClassIconProps extends ComponentProps<"svg"> {
  class: TankClass;
}

const classIcons: Record<
  TankClass,
  (props: ComponentProps<"svg">) => ReactNode
> = {
  [TankClass.TANK_CLASS_TANK_DESTROYER]: ClassIconTankDestroyer,
  [TankClass.TANK_CLASS_HEAVY]: ClassIconHeavy,
  [TankClass.TANK_CLASS_LIGHT]: ClassIconLight,
  [TankClass.TANK_CLASS_MEDIUM]: ClassIconMedium,
};

export function ClassIcon({ class: tankClass, ...props }: ClassIconProps) {
  const Icon = classIcons[tankClass];

  return <Icon {...props} />;
}
