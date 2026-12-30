import type { Vector3 } from "three";

export interface OrbitAngles {
  phi: number;
  theta: number;
}

export interface Orbit {
  angles: OrbitAngles;
  r: number;
  center: Vector3;
}
