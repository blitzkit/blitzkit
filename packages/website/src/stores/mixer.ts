import type {
  GunDefinition,
  TankDefinition,
  TurretDefinition,
} from "@blitzkit/protos";
import { Soapstone } from "soapstone";

export interface MixerGun {
  tank: TankDefinition;
  turret: TurretDefinition;
  gun: GunDefinition;
}

export interface Mixer {
  hull: TankDefinition;
  turret: {
    tank: TankDefinition;
    turret: TurretDefinition;
  };
  gun: MixerGun;
  mask: MixerGun;
}

export const Mixer = new Soapstone<Mixer, Mixer>((data) => data);
