import type { ReactNode } from "react";
import { TankopediaAssaultShellsToy } from "../components/TankopediaAssaultShellsToy";
import { TankopediaFlexibilityToy } from "../components/TankopediaFlexibilityToy";
import { TankopediaReloadToy } from "../components/TankopediaReloadToy";
import { TankopediaRicochetToy } from "../components/TankopediaRicochetToy";
import { TankopediaTraverseToy } from "../components/TankopediaTraverseToy";
import { TankopediaViewRangeToy } from "../components/TankopediaViewRangeToy";
import type { ComputedCharacteristics } from "../types/characteristics";

export interface ToyProps {
  characteristics: ComputedCharacteristics;
}

export const toys: Record<string, (props: ToyProps) => ReactNode> = {
  ricochet: TankopediaRicochetToy,
  traverse: TankopediaTraverseToy,
  reload: TankopediaReloadToy,
  view_range: TankopediaViewRangeToy,
  flexibility: TankopediaFlexibilityToy,
  assault_shells: TankopediaAssaultShellsToy,
};
