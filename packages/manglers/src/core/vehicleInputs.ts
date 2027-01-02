import {
  listTankKeys,
  readTankList,
  tankListPath,
  VehicleComponent,
  vehicleComponentPath,
  vehicleDefinitionsPath,
} from "@blitzkit/core";
import type { AbstractVFS } from "@blitzkit/vfs";
import { NATIONS_PATH } from "../config/wotbFiles";
import { readNations } from "./nations";

export interface Vehicle {
  nation: string;
  tankKey: string;
}

export async function listVehicles(vfs: AbstractVFS) {
  const nations = await readNations(vfs);
  const vehicles: Vehicle[] = [];

  for (const nation of nations) {
    const tanks = await readTankList(vfs, nation);

    for (const tankKey of listTankKeys(tanks)) {
      vehicles.push({ nation, tankKey });
    }
  }

  return vehicles;
}

// The files behind every tank and the components they share
export async function vehicleInputs(vfs: AbstractVFS) {
  const nations = await readNations(vfs);
  const vehicles = await listVehicles(vfs);

  return [
    NATIONS_PATH,
    ...nations.map(tankListPath),
    ...nations.flatMap((nation) =>
      Object.values(VehicleComponent).map((component) =>
        vehicleComponentPath(nation, component),
      ),
    ),
    ...vehicles.map(({ nation, tankKey }) =>
      vehicleDefinitionsPath(nation, tankKey),
    ),
  ];
}
