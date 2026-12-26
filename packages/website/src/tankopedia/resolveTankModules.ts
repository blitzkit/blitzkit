import type {
  EngineDefinition,
  GunDefinition,
  HullDefinition,
  ShellDefinition,
  TankDefinition,
  TrackDefinition,
  TurretDefinition,
} from "@blitzkit/protos";
import { api } from "../api/dynamic";
import type { TankState } from "./tankState";

export interface TankModules {
  tank: TankDefinition;
  hull: HullDefinition;
  turret: TurretDefinition;
  gun: GunDefinition;
  shell: ShellDefinition;
  engine: EngineDefinition;
  track: TrackDefinition;
}

const tanks = await api.tanks();

// Turns the ids held in a tank state into their definitions
export function resolveTankModules(state: TankState) {
  // TODO: consider changing array to a map just like modules
  const tank = tanks.tanks[state.tank];
  const hull = tank.hull!;
  const turret = tank.turrets.find(({ id }) => id === state.turret)!;
  const gun = turret.guns.find(({ id }) => id === state.gun)!;
  const shell = gun.shells.find(({ id }) => id === state.shell)!;
  const engine = tank.engines.find(({ id }) => id === state.engine)!;
  const track = tank.tracks.find(({ id }) => id === state.track)!;

  return {
    tank,
    hull,
    turret,
    gun,
    shell,
    engine,
    track,
  } satisfies TankModules;
}
