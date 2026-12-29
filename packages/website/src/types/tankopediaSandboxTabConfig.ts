import type { ContactShadows } from "@react-three/drei";
import type { ComponentProps } from "react";
import type { TankArmorDisplay } from "./tankArmor";

export interface TankopediaSandboxTabConfig {
  contactShadow: ComponentProps<typeof ContactShadows>;
  armor?: TankArmorDisplay;
  // replaces `armor` while the tank model is hidden under it
  armorWithoutTank?: TankArmorDisplay;
}
