import type {
  AssaultRanges,
  GunDefinition,
  I18nString,
  ShellDefinition,
} from "@blitzkit/protos";
import type { GunDefinitionsList } from "../types/gunDefinitionsList";
import type { ShellKind } from "../types/shellDefinitionsList";
import type { VehicleDefinitionGun } from "../types/vehicleDefinitions";
import { blitzShellKindToBlitzkit } from "./blitzShellKindToBlitzkit";
import { createModuleHealth } from "./moduleHealth";
import type { NationVehicles } from "./nationVehicles";
import { toUniqueId } from "./toUniqueId";

type SharedGun = GunDefinitionsList["shared"][string];

// A gun the way a tank's turret or a vehicle ability builds it. `gun` overrides
// the shared gun entry, which is all an ability has
export function createGunDefinition(
  vehicles: NationVehicles,
  key: string,
  gun: Partial<VehicleDefinitionGun>,
  getString: (name: string) => I18nString,
) {
  const shared = vehicles.guns.shared[key];
  const dispersion = gun.shotDispersionFactors ?? shared.shotDispersionFactors;

  return {
    id: toUniqueId(vehicles.nation, vehicles.guns.ids[key]),
    weight: shared.weight,
    rotation_speed: shared.rotationSpeed,
    name: getString(shared.userString),
    tier: shared.level,
    module_health: createModuleHealth(shared),
    shells: createShellDefinitions(vehicles, shared, getString),
    camouflage_loss: [gun.invisibilityFactorAtShot ?? 0].flat().at(-1)!,
    aim_time: gun.aimingTime ?? shared.aimingTime,
    dispersion_base: gun.shotDispersionRadius ?? shared.shotDispersionRadius,
    dispersion_damaged: dispersion.whileGunDamaged,
    dispersion_shot: dispersion.afterShot,
    dispersion_traverse: dispersion.turretRotation,
    unlocks: [],
    shell_capacity: gun.maxAmmo ?? shared.maxAmmo,
    assault_ranges: createAssaultRanges(gun),
    burst: createBurst(gun),
    gun_type: createGunType(gun),
  } satisfies GunDefinition;
}

function createGunType(gun: Partial<VehicleDefinitionGun>) {
  const reload = gun.reloadTime ?? 0;

  if (gun.clip === undefined) {
    return {
      $case: "regular",
      value: { reload },
    } satisfies GunDefinition["gun_type"];
  }

  const intra_clip = 60 / gun.clip.rate;
  const shell_count = gun.clip.count;

  if (gun.pumpGunMode === true) {
    const shell_reloads = gun.pumpGunReloadTimes!.split(" ").map(Number);

    return {
      $case: "auto_reloader",
      value: { intra_clip, shell_count, shell_reloads },
    } satisfies GunDefinition["gun_type"];
  }

  return {
    $case: "auto_loader",
    value: { intra_clip, clip_reload: reload, shell_count },
  } satisfies GunDefinition["gun_type"];
}

function createBurst(gun: Partial<VehicleDefinitionGun>) {
  if (gun.burst === undefined || gun.burst.count <= 1) return undefined;

  return {
    count: gun.burst.count,
    interval: 60 / gun.burst.rate,
  } satisfies GunDefinition["burst"];
}

function createAssaultRanges(gun: Partial<VehicleDefinitionGun>) {
  const trayShell = gun.extras?.trayShell;

  if (trayShell === undefined) return undefined;

  const types = trayShell.kinds
    .trim()
    .split(/\s+/)
    .map((kind) => {
      if (!(kind in blitzShellKindToBlitzkit)) {
        throw new SyntaxError(`Invalid shell kind: ${kind}`);
      }

      return blitzShellKindToBlitzkit[kind as ShellKind];
    });
  const sectorNames = Object.keys(trayShell.sectors);

  if (sectorNames.length !== 1 || sectorNames[0] !== "sector") {
    throw new SyntaxError("Invalid tray shell sector");
  }

  const ranges = trayShell.sectors.sector.map(({ factor, distance }) => ({
    factor,
    distance,
  }));

  return { types, ranges } satisfies AssaultRanges;
}

function createShellDefinitions(
  vehicles: NationVehicles,
  gun: SharedGun,
  getString: (name: string) => I18nString,
) {
  return Object.entries(gun.shots ?? {}).map(([key, override]) => {
    const shell = vehicles.shells[key];
    // Newer clients keep these on the shell and leave the gun's shot empty
    const shot = typeof override === "string" ? shell : override;
    const [near, far] = shot.piercingPower
      .split(" ")
      .filter((penetration) => penetration !== "")
      .map(Number);
    let explosion_radius: number | undefined;

    if (shell.kind === "HIGH_EXPLOSIVE") {
      explosion_radius = shell.explosionRadius ?? 0;
    }

    return {
      id: toUniqueId(vehicles.nation, shell.id),
      name: getString(shell.userString),
      velocity: shot.speed,
      armor_damage: shell.damage.armor,
      module_damage: shell.damage.devices,
      caliber: shell.caliber,
      normalization: shell.normalizationAngle,
      ricochet: shell.ricochetAngle,
      type: blitzShellKindToBlitzkit[shell.kind],
      explosion_radius,
      icon: shell.icon,
      penetration: { near, far },
      range: shot.maxDistance,
      acceleration: shell.acceleration,
      max_speed: shell.maxSpeed,
    } satisfies ShellDefinition;
  });
}
