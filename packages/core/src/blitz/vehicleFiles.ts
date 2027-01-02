import type { AbstractVFS } from "@blitzkit/vfs";
import { BOT_TANK_PATTERN } from "../config/vehicles";
import type { VehicleDefinitionList } from "../types/vehicleDefinitionList";
import type { VehicleDefinitions } from "../types/vehicleDefinitions";

const VEHICLES_FOLDER = "Data/XML/item_defs/vehicles";

// The files in a nation's components folder
export enum VehicleComponent {
  Chassis = "chassis",
  Engines = "engines",
  FuelTanks = "fuelTanks",
  Guns = "guns",
  Shells = "shells",
  Turrets = "turrets",
}

export function tankListPath(nation: string) {
  return `${VEHICLES_FOLDER}/${nation}/list.xml`;
}

export function vehicleComponentPath(
  nation: string,
  component: VehicleComponent,
) {
  return `${VEHICLES_FOLDER}/${nation}/components/${component}.xml`;
}

export function vehicleDefinitionsPath(nation: string, tankKey: string) {
  return `${VEHICLES_FOLDER}/${nation}/${tankKey}.xml`;
}

export async function readTankList(vfs: AbstractVFS, nation: string) {
  const path = tankListPath(nation);
  const { root } = await vfs.xml<{ root: VehicleDefinitionList }>(path);

  return root;
}

// Every tank a player can drive
export function listTankKeys(tanks: VehicleDefinitionList) {
  return Object.keys(tanks).filter((key) => !BOT_TANK_PATTERN.test(key));
}

export async function readVehicleComponent<Component>(
  vfs: AbstractVFS,
  nation: string,
  component: VehicleComponent,
) {
  const path = vehicleComponentPath(nation, component);
  const { root } = await vfs.xml<{ root: Component }>(path);

  return root;
}

export async function readVehicleDefinitions(
  vfs: AbstractVFS,
  nation: string,
  tankKey: string,
) {
  const path = vehicleDefinitionsPath(nation, tankKey);
  const { root } = await vfs.xml<{ root: VehicleDefinitions }>(path);

  return root;
}
