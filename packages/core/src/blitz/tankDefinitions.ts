import {
  type AugmentProgression,
  type EngineDefinition,
  type Equalizer,
  type GunDefinition,
  type HullDefinition,
  type I18nString,
  ModuleType,
  type ResearchCost,
  type TankDefinition,
  TankDefinitions,
  type TankPrice,
  TankPriceType,
  TankType,
  type TrackDefinition,
  type TurretDefinition,
} from "@blitzkit/protos";
import type { AbstractVFS } from "@blitzkit/vfs";
import { BLITZ_TANK_CLASS_TO_BLITZKIT } from "../config/blitzTankClassToBlitzkit";
import type { CamouflagesXml } from "../types/camouflagesXml";
import type { CombatRolesYaml } from "../types/combatRolesYaml";
import type { ConsumablesCommon } from "../types/consumablesCommon";
import type { ProvisionsCommon } from "../types/provisionsCommon";
import type { SquadBattleTypeStylesYaml } from "../types/squadBattleTypeStylesYaml";
import type { VehicleDefinitionList } from "../types/vehicleDefinitionList";
import type {
  UnlocksListing,
  VehicleDefinitions,
} from "../types/vehicleDefinitions";
import {
  createAugmentProgression,
  readAugmentAttributes,
  readUpgradeProgression,
} from "./augmentProgression";
import type { BlitzTankClass } from "./classes";
import { createCrew } from "./crew";
import { createGameModeIds } from "./gameModes";
import { createGunDefinition } from "./gunDefinitions";
import { createModuleHealth } from "./moduleHealth";
import { readModulePositions } from "./modulePositions";
import {
  createResearchCost,
  createUnlock,
  listModuleUnlocks,
} from "./moduleUnlocks";
import {
  type NationVehicles,
  readNationVehicles,
  resolveModuleId,
} from "./nationVehicles";
import { createTankNames, createTankSlugs } from "./tankSlugs";
import { toUniqueId } from "./toUniqueId";
import {
  createVehicleAbilities,
  listVehicleAbilityItems,
} from "./vehicleAbilities";
import { listTankKeys, readVehicleDefinitions } from "./vehicleFiles";

export interface TankDefinitionsSource {
  nations: string[];
  camouflages: CamouflagesXml;
  combatRoles: CombatRolesYaml;
  squadBattleTypes: SquadBattleTypeStylesYaml;
  gameTypes: SquadBattleTypeStylesYaml;
  // Rows of `nation:tankKey`, health, penetration, module health, damage, armor
  tierEqualizer: string[][];
  consumables: ConsumablesCommon;
  provisions: ProvisionsCommon;
}

// Players get half of what they paid in gold back
const GOLD_PRICE_FACTOR = 2;
const CREDITS_PER_GOLD = 400;

export async function createTankDefinitions(
  vfs: AbstractVFS,
  source: TankDefinitionsSource,
  getString: (name: string) => I18nString,
) {
  const definitions = TankDefinitions.create();
  const nations = new Map<string, NationVehicles>();

  for (const nation of source.nations) {
    const vehicles = await readNationVehicles(vfs, nation);
    nations.set(nation, vehicles);
  }

  const slugs = createTankSlugs(nations.values(), getString);
  const gameModeIds = createGameModeIds(
    source.squadBattleTypes,
    source.gameTypes,
  );
  const camouflages = listLegendaryCamouflages(source.camouflages);
  const equalizers = createEqualizers(source.tierEqualizer);
  const augmentAttributes = await readAugmentAttributes(vfs);
  const abilityItems = listVehicleAbilityItems(
    source.consumables,
    source.provisions,
  );
  const tankCosts = new Map<number, ResearchCost>();

  for (const vehicles of nations.values()) {
    for (const key of listTankKeys(vehicles.tanks)) {
      const vehicle = `${vehicles.nation}:${key}`;
      const tank = vehicles.tanks[key];
      const root = await readVehicleDefinitions(vfs, vehicles.nation, key);

      const id = toUniqueId(vehicles.nation, tank.id);
      const tags = tank.tags.split(" ");
      const { name, name_full } = createTankNames(tank, getString);
      const roles = createRoles(tank, source.combatRoles, gameModeIds);
      const modules = createModules(vehicles, root, getString);

      const module_positions = await readModulePositions(vfs, vehicles, key);
      let augment_progression: AugmentProgression | undefined;

      if (root.upgradeProgression !== undefined) {
        const xml = await readUpgradeProgression(vfs, vehicles.nation, key);
        augment_progression = createAugmentProgression(
          xml,
          augmentAttributes,
          getString,
        );
      }

      for (const [successor, cost] of modules.successors) {
        tankCosts.set(successor, cost);
      }

      definitions.tanks[id] = {
        ...roles,

        id,
        dev_name: key,
        slug: slugs.get(id)!,
        nation: vehicles.nation,
        name,
        name_full,
        ancestors: [],
        successors: [...modules.successors.keys()],
        tier: tank.level,
        class: resolveTankClass(vehicle, tags),
        type: resolveTankType(tank, tags),
        price: createPrice(tank),
        tags,
        testing: tags.includes("testTank") || tank.level === 11,
        deprecated: tags.includes("deprecated"),
        fixed_camouflage: tags.includes("eventCamouflage_user"),
        camouflages: camouflages.get(vehicle) ?? [],
        crew: createCrew(root.crew),
        hull: createHull(vehicles, root),
        turrets: modules.turrets,
        engines: modules.engines,
        tracks: modules.tracks,
        module_positions,
        augment_progression,
        vehicle_abilities: createVehicleAbilities(
          nations,
          vehicle,
          root,
          abilityItems,
          getString,
        ),
        equalizer: equalizers.get(vehicle),
        equipment_preset: [root.optDevicePreset].flat().at(-1)!,
        max_consumables: root.consumableSlots,
        max_provisions: root.provisionSlots,
        speed_forwards: root.speedLimits.forward,
        speed_backwards: root.speedLimits.backward,
        camouflage_still: root.invisibility.still,
        camouflage_moving: root.invisibility.moving,
        camouflage_on_fire: root.invisibility.firePenalty,
      } satisfies TankDefinition;
    }
  }

  for (const tank of Object.values(definitions.tanks)) {
    tank.research_cost = tankCosts.get(tank.id);

    for (const successor of tank.successors) {
      definitions.tanks[successor].ancestors.push(tank.id);
    }
  }

  return definitions;
}

// The modules of a tank, and the tanks they research with their costs
function createModules(
  vehicles: NationVehicles,
  root: VehicleDefinitions,
  getString: (name: string) => I18nString,
) {
  const costs = new Map<string, ResearchCost>();
  const successors = new Map<number, ResearchCost>();
  const tracks: TrackDefinition[] = [];
  const engines: EngineDefinition[] = [];
  const turrets: TurretDefinition[] = [];

  function createUnlocks(listing: UnlocksListing) {
    const unlocks = listModuleUnlocks(vehicles, listing);

    for (const unlock of unlocks) {
      const cost = createResearchCost(unlock);

      if (unlock.type === ModuleType.MODULE_TYPE_VEHICLE) {
        successors.set(unlock.id, cost);
      } else {
        costs.set(`${unlock.type}-${unlock.id}`, cost);
      }
    }

    return unlocks.map(createUnlock);
  }

  for (const [key, track] of Object.entries(root.chassis)) {
    const [resistance_hard, resistance_medium, resistance_soft] =
      track.terrainResistance.split(" ").map(Number);

    tracks.push({
      id: resolveModuleId(vehicles, ModuleType.MODULE_TYPE_TRACKS, key),
      weight: track.weight,
      name: getString(track.userString),
      traverse_speed: track.rotationSpeed,
      dispersion_move: track.shotDispersionFactors.vehicleMovement,
      dispersion_traverse: track.shotDispersionFactors.vehicleRotation,
      resistance_hard,
      resistance_medium,
      resistance_soft,
      module_health: createModuleHealth(track),
      tier: track.level,
      unlocks: createUnlocks(track.unlocks),
    });
  }

  for (const [key, { unlocks }] of Object.entries(root.engines)) {
    const engine = vehicles.engines.shared[key];

    engines.push({
      id: resolveModuleId(vehicles, ModuleType.MODULE_TYPE_ENGINE, key),
      name: getString(engine.userString),
      fire_chance: engine.fireStartingChance,
      module_health: createModuleHealth(engine),
      tier: engine.level,
      weight: engine.weight,
      power: engine.power,
      unlocks: createUnlocks(unlocks),
    });
  }

  for (const [key, turret] of Object.entries(root.turrets0)) {
    const unlocks = createUnlocks(turret.unlocks);
    const guns = Object.entries(turret.guns).map(
      ([gunKey, gun]) =>
        ({
          ...createGunDefinition(vehicles, gunKey, gun, getString),

          unlocks: createUnlocks(gun.unlocks),
        }) satisfies GunDefinition,
    );

    turrets.push({
      id: resolveModuleId(vehicles, ModuleType.MODULE_TYPE_TURRET, key),
      traverse_speed: turret.rotationSpeed,
      name: getString(turret.userString),
      tier: turret.level,
      guns,
      health: turret.maxHealth,
      rotator_health: createModuleHealth(turret.turretRotatorHealth),
      surveying_device_health: createModuleHealth(turret.surveyingDeviceHealth),
      view_range: turret.circularVisionRadius,
      weight: turret.weight,
      unlocks,
    });
  }

  // Any module can research any other, so costs are only complete by now
  for (const track of tracks) {
    track.research_cost = costs.get(
      `${ModuleType.MODULE_TYPE_TRACKS}-${track.id}`,
    );
  }

  for (const engine of engines) {
    engine.research_cost = costs.get(
      `${ModuleType.MODULE_TYPE_ENGINE}-${engine.id}`,
    );
  }

  for (const turret of turrets) {
    turret.research_cost = costs.get(
      `${ModuleType.MODULE_TYPE_TURRET}-${turret.id}`,
    );

    for (const gun of turret.guns) {
      gun.research_cost = costs.get(`${ModuleType.MODULE_TYPE_GUN}-${gun.id}`);
    }
  }

  return { tracks, engines, turrets, successors };
}

function createHull(vehicles: NationVehicles, root: VehicleDefinitions) {
  const [fuelTank] = Object.keys(root.fuelTanks);

  return {
    health: root.hull.maxHealth,
    weight: root.hull.weight,
    ammo_bay_health: createModuleHealth(root.hull.ammoBayHealth),
    fuel_tank_health: createModuleHealth(vehicles.fuelTanks.shared[fuelTank]),
  } satisfies HullDefinition;
}

function createRoles(
  tank: VehicleDefinitionList[string],
  combatRoles: CombatRolesYaml,
  gameModeIds: Map<string, string>,
) {
  const roles: Record<string, number> = {};
  let gameplay_role: number | undefined;

  for (const [gameMode, role] of Object.entries(tank.combatRole ?? {})) {
    const roleId = combatRoles[role].id;

    if (gameMode === "gameplay") {
      gameplay_role = roleId;
      continue;
    }

    const name = gameMode.toLowerCase();

    if (!gameModeIds.has(name)) {
      throw new Error(`Unknown game mode ${gameMode} on ${tank.userString}`);
    }

    roles[gameModeIds.get(name)!] = roleId;
  }

  return { roles, gameplay_role };
}

function createPrice(tank: VehicleDefinitionList[string]) {
  if (tank.sellPrice !== undefined) {
    return {
      type: TankPriceType.TANK_PRICE_TYPE_GOLD,
      value: tank.sellPrice["#text"] * GOLD_PRICE_FACTOR,
    } satisfies TankPrice;
  }

  let value: number;

  if (typeof tank.price === "number") {
    value = tank.price;
  } else {
    value = tank.price["#text"] * CREDITS_PER_GOLD;
  }

  return {
    type: TankPriceType.TANK_PRICE_TYPE_CREDITS,
    value,
  } satisfies TankPrice;
}

export function resolveTankClass(vehicle: string, tags: string[]) {
  const tankClass = tags.find((tag) => tag in BLITZ_TANK_CLASS_TO_BLITZKIT);

  if (tankClass === undefined) {
    throw new Error(`Unknown tank class for ${vehicle}`);
  }

  return BLITZ_TANK_CLASS_TO_BLITZKIT[tankClass as BlitzTankClass];
}

export function resolveTankType(
  tank: VehicleDefinitionList[string],
  tags: string[],
) {
  if (tags.includes("collectible")) return TankType.TANK_TYPE_COLLECTOR;

  if (typeof tank.price !== "number" && "gold" in tank.price) {
    return TankType.TANK_TYPE_PREMIUM;
  }

  return TankType.TANK_TYPE_RESEARCHABLE;
}

// The camouflages each tank sells for gold, by `nation:tankKey`
function listLegendaryCamouflages({ camouflages }: CamouflagesXml) {
  const byVehicle = new Map<string, number[]>();

  for (const camouflage of Object.values(camouflages)) {
    if (camouflage.unlockCostCategory !== "legendary-skins-gold") continue;

    const names = new Set(
      [camouflage.vehicleFilter.include ?? []]
        .flat()
        .flatMap(({ vehicle }) => vehicle?.name ?? []),
    );

    for (const name of names) {
      if (!byVehicle.has(name)) byVehicle.set(name, []);

      byVehicle.get(name)!.push(camouflage.id);
    }
  }

  return byVehicle;
}

function createEqualizers(rows: string[][]) {
  return new Map(
    rows.map(([vehicle, ...values]) => {
      const [health, penetration, module_health, damage, armor] =
        values.map(Number);

      return [
        vehicle,
        {
          health,
          penetration,
          module_health,
          damage,
          armor,
        } satisfies Equalizer,
      ];
    }),
  );
}
