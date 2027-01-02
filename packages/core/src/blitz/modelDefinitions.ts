import {
  type Armor,
  type BoundingBox,
  type GunModelDefinition,
  ModelDefinitions,
  type ModelDefinition,
  ModuleType,
  type PitchLimits,
  type PitchLimitsExtrema,
  type ProtoVector3,
  type TrackModelDefinition,
  type TurretModelDefinition,
  type YawLimits,
} from "@blitzkit/protos";
import type { AbstractVFS } from "@blitzkit/vfs";
import { Box3, Vector3, type Vector3Tuple } from "three";
import { GUN_MODEL_OVERRIDES } from "../config/vehicles";
import type { GunDefinitionsList } from "../types/gunDefinitionsList";
import type { TankParameters } from "../types/tankParameters";
import type { VehicleDefinitionArmor } from "../types/vehicleDefinitionArmor";
import type {
  VehicleDefinitionGun,
  VehicleDefinitions,
} from "../types/vehicleDefinitions";
import { readCollisionBoundingBoxes } from "./collisionBoundingBoxes";
import {
  type NationVehicles,
  readNationVehicles,
  resolveModuleId,
} from "./nationVehicles";
import { tankParametersPath } from "./skinPresets";
import { toUniqueId } from "./toUniqueId";
import { listTankKeys, readVehicleDefinitions } from "./vehicleFiles";

type Chassis = VehicleDefinitions["chassis"][string];
type Turret = VehicleDefinitions["turrets0"][string];

const ARMOR_PATTERN = /^armor_(\d+)/;
const FULL_YAW = 360;

// What the parts of one tank are made from
interface TankModelSource {
  vehicles: NationVehicles;
  vehicle: string;
  id: number;
  parameters: TankParameters;
  boxes: Map<string, Box3>;
}

export async function createModelDefinitions(
  vfs: AbstractVFS,
  nations: string[],
) {
  const definitions = ModelDefinitions.create();

  for (const nation of nations) {
    const vehicles = await readNationVehicles(vfs, nation);

    for (const key of listTankKeys(vehicles.tanks)) {
      const vehicle = `${nation}:${key}`;
      const id = toUniqueId(nation, vehicles.tanks[key].id);
      const root = await readVehicleDefinitions(vfs, nation, key);
      const parameters = await vfs.yaml<TankParameters>(
        tankParametersPath(vehicle),
      );
      const boxes = await readCollisionBoundingBoxes(
        vfs,
        nation,
        key,
        root.hull.turretInitialRotation,
      );

      definitions.models[id] = createModel(
        { vehicles, vehicle, id, parameters, boxes },
        root,
      );
    }
  }

  return definitions;
}

function createModel(source: TankModelSource, root: VehicleDefinitions) {
  const tracks: Record<number, TrackModelDefinition> = {};
  const turrets: Record<number, TurretModelDefinition> = {};

  for (const [key, chassis] of Object.entries(root.chassis)) {
    const id = resolveModuleId(
      source.vehicles,
      ModuleType.MODULE_TYPE_TRACKS,
      key,
    );
    tracks[id] = createTrack(chassis);
  }

  for (const [key, turret] of Object.entries(root.turrets0)) {
    const id = resolveModuleId(
      source.vehicles,
      ModuleType.MODULE_TYPE_TURRET,
      key,
    );
    turrets[id] = createTurret(source, turret);
  }

  return {
    armor: createArmor(root.hull.armor),
    turret_origin: parseVector(root.hull.turretPositions.turret),
    initial_turret_rotation: root.hull.turretInitialRotation,
    bounding_box: createBoundingBox(source.boxes.get("hull")!),
    turrets,
    tracks,
  } satisfies ModelDefinition;
}

function createTrack(chassis: Chassis) {
  return {
    thickness: armorThickness(chassis.armor.leftTrack),
    origin: parseVector(chassis.hullPosition),
  } satisfies TrackModelDefinition;
}

function createTurret(source: TankModelSource, turret: Turret) {
  const [min, max] = parseNumbers([turret.yawLimits].flat().at(-1)!);
  const guns: Record<number, GunModelDefinition> = {};
  let yaw: YawLimits | undefined;

  if (max - min !== FULL_YAW) yaw = { min, max };

  for (const [key, gun] of Object.entries(turret.guns)) {
    const id = resolveModuleId(
      source.vehicles,
      ModuleType.MODULE_TYPE_GUN,
      key,
    );
    guns[id] = createGun(source, gun, source.vehicles.guns.shared[key]);
  }

  return {
    armor: createArmor(turret.armor),
    gun_origin: parseVector([turret.gunPosition].flat()[0]),
    model_id: modelId(turret.models.undamaged),
    yaw,
    guns,
    bounding_box: createBoundingBox(
      turretBox(source, turret, yaw === undefined),
    ),
  } satisfies TurretModelDefinition;
}

function turretBox(
  source: TankModelSource,
  turret: Turret,
  isFullYaw: boolean,
) {
  let name = fileStem(turret.hitTester.collisionModel).toLowerCase();

  // HACK: some turrets name a collision mesh that isn't there
  if (!source.boxes.has(name) && isFullYaw) name = "turret_01";

  // Tanks without a turret have no mesh for it, but any other should
  if (!source.boxes.has(name)) {
    if (isFullYaw) {
      console.warn(`${source.vehicle} has no collision mesh for ${name}`);
    }

    const origin = new Vector3();
    return new Box3(origin, origin);
  }

  return source.boxes.get(name)!;
}

function createGun(
  source: TankModelSource,
  gun: VehicleDefinitionGun,
  shared: GunDefinitionsList["shared"][string],
) {
  let model_id = modelId(gun.models.undamaged);
  let mask: number | undefined;

  if (GUN_MODEL_OVERRIDES.has(source.id)) {
    model_id = GUN_MODEL_OVERRIDES.get(source.id)!;
  }

  const maskName = `gun_${model_id.toString().padStart(2, "0")}`;
  const maskSlice = source.parameters.maskSlice?.[maskName];

  if (maskSlice?.enabled) mask = maskSlice.planePosition[1];

  return {
    armor: createArmor(gun.armor),
    model_id,
    mask,
    thickness: armorThickness(gun.armor.gun ?? 0),
    pitch: createPitchLimits(gun, shared),
  } satisfies GunModelDefinition;
}

function createPitchLimits(
  gun: VehicleDefinitionGun,
  shared: GunDefinitionsList["shared"][string],
) {
  const limits = [gun.pitchLimits ?? shared.pitchLimits].flat().at(-1)!;
  const [min, max] = parseNumbers(limits);

  // The client merges shared and per-tank values one field at a time: front,
  // back and transition each fall back on the shared gun
  const extra = {
    ...shared.extraPitchLimits,
    ...gun.extraPitchLimits,
  };

  return {
    min,
    max,
    front: createPitchExtrema(extra.front),
    back: createPitchExtrema(extra.back),
    // A repeated tag overwrites the last one, and one value covers both
    transition: [extra.transition ?? []].flat().at(-1),
  } satisfies PitchLimits;
}

// Takes "min max range" in degrees
function createPitchExtrema(raw?: string) {
  if (raw === undefined) return undefined;

  const [min, max, range] = parseNumbers(raw);
  return { min, max, range } satisfies PitchLimitsExtrema;
}

function createArmor(raw: VehicleDefinitionArmor) {
  const thickness: Record<number, number> = {};
  const spaced: number[] = [];

  for (const [name, plate] of Object.entries(raw)) {
    if (!name.startsWith("armor_")) continue;

    const match = ARMOR_PATTERN.exec(name);

    if (match === null) throw new SyntaxError(`Invalid armor id: ${name}`);

    const id = Number(match[1]);

    if (Array.isArray(plate)) {
      thickness[id] = plate.at(-1)!;
      continue;
    }

    thickness[id] = armorThickness(plate);

    if (typeof plate !== "number") spaced.push(id);
  }

  return { thickness, spaced } satisfies Armor;
}

// Plates with more than a thickness, like the chance to be hit, keep it as text
function armorThickness(plate: number | { "#text": number }) {
  return typeof plate === "number" ? plate : plate["#text"];
}

function createBoundingBox({ min, max }: Box3) {
  return {
    min: createVector(min.toArray()),
    max: createVector(max.toArray()),
  } satisfies BoundingBox;
}

function createVector([x, y, z]: Vector3Tuple) {
  return { x, y, z: -z } satisfies ProtoVector3;
}

function parseVector(raw: string) {
  return createVector(parseNumbers(raw) as Vector3Tuple);
}

function parseNumbers(raw: string) {
  return raw.trim().split(/\s+/).map(Number);
}

// Takes paths like `.../Gun_02.model`
function modelId(path: string) {
  return Number(fileStem(path).split("_")[1]);
}

function fileStem(path: string) {
  return path
    .split("/")
    .at(-1)!
    .replace(/\.[^.]*$/, "");
}
