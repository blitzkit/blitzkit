import { Color } from "three";
import { TankopediaSandboxTab } from "../stores/tankopediaPersistent/constants";
import { TankArmorPlateStyle } from "../types/tankArmor";
import type { TankopediaSandboxTabConfig } from "../types/tankopediaSandboxTabConfig";

export const TANKOPEDIA_SANDBOX_CONTACT_SHADOW = {
  scale: 10,
  width: 1.5,
  height: 1.5,
  near: 0,
  far: 1,
  opacity: 2,
  blur: 2 ** 1,
  resolution: 2 ** 6,
} satisfies TankopediaSandboxTabConfig["contactShadow"];

const STATIC_ARMOR = {
  adheresToToggledLayers: true,
  clipGun: true,

  armorPlateStyle: {
    style: TankArmorPlateStyle.Thickness,
    opacity: 0.75,
    outline: { brightness: 2, opacity: 0.75 },
  },

  modules: {
    lit: false,
    editable: true,
    opacity: 0.75,
    outline: { brightness: 2, opacity: 0.75 },
  },
} satisfies TankopediaSandboxTabConfig["armor"];

export const TANKOPEDIA_SANDBOX_TAB_CONFIGS: Record<
  TankopediaSandboxTab,
  TankopediaSandboxTabConfig
> = {
  [TankopediaSandboxTab.Model]: {
    contactShadow: TANKOPEDIA_SANDBOX_CONTACT_SHADOW,
  },

  [TankopediaSandboxTab.DynamicArmor]: {
    contactShadow: TANKOPEDIA_SANDBOX_CONTACT_SHADOW,
  },

  [TankopediaSandboxTab.StaticArmor]: {
    contactShadow: TANKOPEDIA_SANDBOX_CONTACT_SHADOW,

    armor: STATIC_ARMOR,

    // there's no tank left to see through to
    armorWithoutTank: {
      ...STATIC_ARMOR,

      armorPlateStyle: { ...STATIC_ARMOR.armorPlateStyle, opacity: 1 },
      modules: { ...STATIC_ARMOR.modules, opacity: 1 },
    },
  },

  [TankopediaSandboxTab.Modules]: {
    contactShadow: {
      ...TANKOPEDIA_SANDBOX_CONTACT_SHADOW,
      opacity: 0.5,
    },

    armor: {
      adheresToToggledLayers: false,
      clipGun: false,

      armorPlateStyle: {
        style: TankArmorPlateStyle.Ghost,
        color: new Color(0x404040),
        opacity: 2 ** -2,
        outline: { brightness: 2, opacity: 0.5 },
      },

      modules: {
        lit: true,
        editable: false,
        opacity: 1,
        outline: { brightness: 2, opacity: 0.5 },
      },
    },
  },
};
