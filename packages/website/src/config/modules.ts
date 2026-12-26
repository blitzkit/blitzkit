import {
  blueDark,
  bronzeDark,
  goldDark,
  grassDark,
  indigoDark,
  irisDark,
  mauveDark,
  orangeDark,
  plumDark,
  rubyDark,
  skyDark,
  tealDark,
  tomatoDark,
  violetDark,
  yellowDark,
} from "@radix-ui/colors";
import {
  ModuleKind,
  type ModuleColor,
  type ModuleKindNames,
} from "../types/modules";

export const MODULE_KIND_NAMES = new Map([
  [ModuleKind.Armor, { blitzkit: "armor" }],
  [ModuleKind.Track, { blitzkit: "track", game: ["leftTrack", "rightTrack"] }],
  [ModuleKind.Gun, { blitzkit: "gun" }],
  [ModuleKind.GunBreech, { blitzkit: "gun_breech", game: ["gunBreech"] }],
  [ModuleKind.Engine, { blitzkit: "engine" }],
  [ModuleKind.Transmission, { blitzkit: "transmission" }],
  [ModuleKind.FuelTank, { blitzkit: "fuel_tank", game: ["fuelTank"] }],
  [ModuleKind.AmmoBay, { blitzkit: "ammo_bay", game: ["ammoBay"] }],
  [
    ModuleKind.TurretRotator,
    { blitzkit: "turret_rotator", game: ["turretRotator"] },
  ],
  [
    ModuleKind.SurveyingDevice,
    { blitzkit: "surveying_device", game: ["surveyingDevice"] },
  ],
  [ModuleKind.Radio, { blitzkit: "radio" }],
  [ModuleKind.Driver, { blitzkit: "driver" }],
  [ModuleKind.Commander, { blitzkit: "commander" }],
  [ModuleKind.Gunner, { blitzkit: "gunner" }],
  [ModuleKind.Loader, { blitzkit: "loader" }],
  [ModuleKind.Radioman, { blitzkit: "radioman" }],
] satisfies [ModuleKind, ModuleKindNames][]);

// in the order of the legend
export const MODULE_COLORS = new Map<ModuleKind, ModuleColor>([
  [ModuleKind.Armor, { scale: mauveDark, separator: true }],

  [ModuleKind.Commander, { scale: rubyDark }],
  [ModuleKind.Loader, { scale: violetDark }],
  [ModuleKind.Gunner, { scale: plumDark }],
  [ModuleKind.Driver, { scale: bronzeDark }],
  [ModuleKind.Radioman, { scale: irisDark, separator: true }],

  [ModuleKind.Gun, { scale: blueDark }],
  [ModuleKind.GunBreech, { scale: tealDark }],
  [ModuleKind.AmmoBay, { scale: yellowDark, separator: true }],

  [ModuleKind.Track, { scale: indigoDark }],
  [ModuleKind.FuelTank, { scale: orangeDark }],
  [ModuleKind.Engine, { scale: tomatoDark }],
  [ModuleKind.Transmission, { scale: goldDark, separator: true }],

  [ModuleKind.TurretRotator, { scale: grassDark }],
  [ModuleKind.SurveyingDevice, { scale: skyDark }],
  [ModuleKind.Radio, { scale: mauveDark }],
]);

// these have a thickness that shells go through, like spaced armor
export const EXTERNAL_MODULE_KINDS = new Set([
  ModuleKind.Track,
  ModuleKind.Gun,
]);
