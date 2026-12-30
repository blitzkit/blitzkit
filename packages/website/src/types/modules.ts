import type { Strings } from "@blitzkit/i18n";
import type { BufferGeometry, Matrix4 } from "three";
import type { RadixScale } from "../ui/color";

// A mesh of a modules model (`<nation>/<dev_name>.glb`), named after the
// game's vehicle module it stands for
export enum ModuleKind {
  Armor,
  Track,
  Gun,
  /**
   * Not a module of its own in the client: the `gun` and `gunBreech` materials
   * (`XML/item_defs/vehicles/common/vehicle.xml`) both damage `gunHealth`, but
   * shells treat them differently:
   *
   *                              gun     gunBreech
   *   vehicleDamageFactor        0.0     1.0
   *   chanceToHitByProjectile    0.33    1.0
   *   chanceToHitByExplosion     0.33    1.0
   *   useArmorHomogenization     false   true
   *   useHitAngle                false   true
   *   collideOnceOnly            true    false
   *
   * So the barrel works like spaced armor, while the breech works like primary
   * armor that also damages the gun. Its thickness is `<gunBreech>` in the
   * gun's `<armor>`, 0 on every tank known to have one.
   *
   * TODO: port breech hits to the shot calculation, it is only displayed now
   */
  GunBreech,
  Engine,
  Transmission,
  FuelTank,
  AmmoBay,
  TurretRotator,
  SurveyingDevice,
  Radio,
  Driver,
  Commander,
  Gunner,
  Loader,
  Radioman,
}

export interface ModuleKindNames {
  blitzkit: keyof Strings["tanks"]["modules"];
  // mesh names in the modules model, the same as `blitzkit` when left out
  game?: string[];
}

export interface ModuleColor {
  scale: RadixScale;
  // leaves a gap below the entry in the legend
  separator?: boolean;
}

export interface ModulesLegendItem extends ModuleColor {
  kind: ModuleKind;
}

export interface TankModule {
  id: string;
  name: string;
  kind: ModuleKind;
  geometry: BufferGeometry;
  matrix: Matrix4;
}

export interface TankModules {
  hull: TankModule[];
  turret: TankModule[];
  gun: TankModule[];
}
