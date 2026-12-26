import type { Color } from "three";

export enum ArmorType {
  Primary,
  Spaced,
  Module,
}

export enum TankArmorPlateStyle {
  // colored by thickness and selectable
  Thickness,
  // see-through, so that the modules stand out
  Ghost,
}

export interface TankArmorOutlineStyle {
  // multiplies the color of the surface
  brightness: number;
  opacity: number;
}

export interface TankArmorThicknessPlates {
  style: TankArmorPlateStyle.Thickness;
  opacity: number;
  outline: TankArmorOutlineStyle;
}

export interface TankArmorGhostPlates {
  style: TankArmorPlateStyle.Ghost;
  color: Color;
  opacity: number;
  outline: TankArmorOutlineStyle;
}

export interface TankArmorModules {
  // static armor's own scene, drawn over the tank, has no lights
  lit: boolean;
  // the thickness of tracks and guns can be edited
  editable: boolean;
  opacity: number;
  outline: TankArmorOutlineStyle;
}

export interface TankArmorDisplay {
  // TankArmorLayers can be hidden
  adheresToToggledLayers: boolean;
  // cuts the gun off behind its mask
  clipGun: boolean;
  armorPlateStyle: TankArmorThicknessPlates | TankArmorGhostPlates;
  modules: TankArmorModules;
}

// what can be shown or hidden in static armor
export enum TankArmorLayer {
  Primary,
  Spaced,
  Module,
}

export interface ThicknessRange {
  value: number;
}

export interface ArmorColorStop {
  ratio: number;
  color: string;
}
