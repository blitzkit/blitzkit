import { ModuleType } from "@blitzkit/protos";
import type { AbstractVFS } from "@blitzkit/vfs";
import type { ChassisDefinitionsList } from "../types/chassisDefinitionsList";
import type { EngineDefinitionsList } from "../types/engineDefinitionsList";
import type { FuelTankDefinitionsList } from "../types/fuelTankDefinitionsList";
import type { GunDefinitionsList } from "../types/gunDefinitionsList";
import type { ShellDefinitionsList } from "../types/shellDefinitionsList";
import type { TurretDefinitionsList } from "../types/turretDefinitionsList";
import type { VehicleDefinitionList } from "../types/vehicleDefinitionList";
import { toUniqueId } from "./toUniqueId";
import {
  readTankList,
  readVehicleComponent,
  VehicleComponent,
} from "./vehicleFiles";

// A nation's tanks and the components they share
export interface NationVehicles {
  nation: string;
  tanks: VehicleDefinitionList;
  chassis: ChassisDefinitionsList;
  engines: EngineDefinitionsList;
  fuelTanks: FuelTankDefinitionsList;
  guns: GunDefinitionsList;
  shells: ShellDefinitionsList;
  turrets: TurretDefinitionsList;
}

export async function readNationVehicles(vfs: AbstractVFS, nation: string) {
  const tanks = await readTankList(vfs, nation);
  const chassis = await readVehicleComponent<ChassisDefinitionsList>(
    vfs,
    nation,
    VehicleComponent.Chassis,
  );
  const engines = await readVehicleComponent<EngineDefinitionsList>(
    vfs,
    nation,
    VehicleComponent.Engines,
  );
  const fuelTanks = await readVehicleComponent<FuelTankDefinitionsList>(
    vfs,
    nation,
    VehicleComponent.FuelTanks,
  );
  const guns = await readVehicleComponent<GunDefinitionsList>(
    vfs,
    nation,
    VehicleComponent.Guns,
  );
  const shells = await readVehicleComponent<ShellDefinitionsList>(
    vfs,
    nation,
    VehicleComponent.Shells,
  );
  const turrets = await readVehicleComponent<TurretDefinitionsList>(
    vfs,
    nation,
    VehicleComponent.Turrets,
  );

  return {
    nation,
    tanks,
    chassis,
    engines,
    fuelTanks,
    guns,
    shells,
    turrets,
  } satisfies NationVehicles;
}

export function resolveModuleId(
  vehicles: NationVehicles,
  type: ModuleType,
  key: string | number,
) {
  let ids: Record<string, number>;

  switch (type) {
    case ModuleType.MODULE_TYPE_VEHICLE: {
      if (!(key in vehicles.tanks)) {
        throw new Error(`Unknown tank ${vehicles.nation}:${key}`);
      }

      return toUniqueId(vehicles.nation, vehicles.tanks[key].id);
    }

    case ModuleType.MODULE_TYPE_TRACKS: {
      ids = vehicles.chassis.ids;
      break;
    }

    case ModuleType.MODULE_TYPE_ENGINE: {
      ids = vehicles.engines.ids;
      break;
    }

    case ModuleType.MODULE_TYPE_GUN: {
      ids = vehicles.guns.ids;
      break;
    }

    case ModuleType.MODULE_TYPE_TURRET: {
      ids = vehicles.turrets.ids;
      break;
    }

    default: {
      throw new Error(`Modules of type ${type} have no IDs`);
    }
  }

  if (!(key in ids)) {
    throw new Error(
      `Unknown module ${vehicles.nation}:${key} of type ${ModuleType[type]}`,
    );
  }

  return toUniqueId(vehicles.nation, ids[key]);
}
