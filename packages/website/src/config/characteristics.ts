import { blitzkitToBlitzShellKind, isExplosive } from "@blitzkit/core";
import { TankClass, type GunDefinition } from "@blitzkit/protos";
import type { Vector2Tuple } from "three";
import { averageDamageFactor } from "../tankopedia/averageDamageFactor";
import { hullTraverseSpeed } from "../tankopedia/hullTraverseSpeed";
import {
  incomingDamageCoefficient,
  IncomingShellKind,
  incomingShellKind,
} from "../tankopedia/incomingDamageCoefficient";
import { isLargeHighExplosive } from "../tankopedia/isLargeHighExplosive";
import { moduleHealth } from "../tankopedia/moduleHealth";
import { moduleProtection } from "../tankopedia/moduleProtection";
import { moduleRepairedHealth } from "../tankopedia/moduleRepairedHealth";
import { moduleRepairSpeed } from "../tankopedia/moduleRepairSpeed";
import { rawTerrainCoefficient } from "../tankopedia/rawTerrainCoefficient";
import { tankClassToBlitzTankClass } from "../tankopedia/tankClass";
import {
  CharacteristicType,
  type Characteristic,
} from "../types/characteristics";
import { DuelSide } from "../types/duelSide";
import { ModuleExtra } from "../types/moduleExtra";

// The reload a gun shows. An auto reloader has no single one, so it shows none
function reloadOf(gun: GunDefinition) {
  const type = gun.gun_type;

  if (type?.$case === "regular") return type.value.reload;
  if (type?.$case === "auto_loader") return type.value.clip_reload;

  return 0;
}

// The shells in a gun's clip, or none for a gun without one
function shellsPerClipOf(gun: GunDefinition) {
  const type = gun.gun_type;

  if (type?.$case === "auto_loader") return type.value.shell_count;
  if (type?.$case === "auto_reloader") return type.value.shell_count;

  return 0;
}

// The time between a clip's shells, or none for a gun without a clip
function intraClipOf(gun: GunDefinition) {
  const type = gun.gun_type;

  if (type?.$case === "auto_loader") return type.value.intra_clip;
  if (type?.$case === "auto_reloader") return type.value.intra_clip;

  return 0;
}

/**
 * peek-a-boo assumes at least this many seconds between shots to account for
 * peeking out, aiming, and retreating
 */
const PEEKABOO_MIN_CYCLE = 10;

// characteristics prefixed with an underscore are compute time only; they are never rendered
export const CHARACTERISTICS = {
  gun_type: {
    type: CharacteristicType.Enum,

    compute({ gun }) {
      return gun.gun_type!.$case;
    },
  },

  _average_damage_factor: {
    type: CharacteristicType.Number,

    compute({ script }) {
      let c = 1;

      script(DuelSide.Protagonist, "TungstenTip", (effect) => {
        c *= averageDamageFactor(effect);
      });

      return c;
    },
  },

  // The damage a shell carries, which a splash loses some of to armor before
  // `_damage_coefficient` applies
  _shell_damage: {
    type: CharacteristicType.Number,

    compute({ shell, shellAugment, characteristic }): number {
      const c = characteristic("_average_damage_factor") as number;
      let damage = shell.armor_damage;

      shellAugment("SHELL_DAMAGE", (value) => {
        damage += value;
      });

      return c * damage;
    },
  },

  _damage_coefficient: {
    type: CharacteristicType.Number,

    compute({ shell, environment, equalizer, script }) {
      const kind = incomingShellKind(shell);
      let c = incomingDamageCoefficient(script, DuelSide.Antagonist, kind);

      if (environment.equalize) c *= equalizer.damage;

      return c;
    },
  },

  // Compute time only: damage before the assault shell falloff
  _base_damage: {
    type: CharacteristicType.Number,

    compute({ characteristic }): number {
      const damage = characteristic("_shell_damage") as number;
      const coefficient = characteristic("_damage_coefficient") as number;

      return coefficient * damage;
    },
  },

  damage: {
    type: CharacteristicType.Number,

    compute({ shell, environment, gun, characteristic }) {
      const damage = characteristic("_base_damage") as number;

      if (!gun.assault_ranges?.types.includes(shell.type)) return damage;

      const range = gun.assault_ranges.ranges.find(
        ({ distance }) => distance >= environment.distance,
      );

      return damage * (range?.factor ?? 0);
    },
  },

  _reload_coefficient: {
    type: CharacteristicType.Number,

    compute({ script, degressive, gun }) {
      let c0 = 1;

      script(
        DuelSide.Protagonist,
        "miscAttrs/gunReloadTimeFactor",
        (effect) => {
          c0 += effect.bonusValues!.percent / 100;
        },
      );

      const c1 = degressive("loader");

      let c2 = 1;

      // adrenaline only affects regular guns
      if (gun.gun_type!.$case === "regular") {
        script(DuelSide.Protagonist, "Berserk", (effect) => {
          c2 += effect.bonusValues!.gunReloadSpeedIncrease / 100;
        });
      }

      return (c0 * c1) / c2;
    },
  },

  reload: {
    type: CharacteristicType.Number,

    should_render({ gun }) {
      return gun.gun_type!.$case !== "auto_reloader";
    },

    compute({ gun, characteristic, augment }): number {
      if (gun.gun_type!.$case === "auto_reloader") return -Infinity;

      const c = characteristic("_reload_coefficient") as number;
      let reload = 0;

      augment("GUN_RELOAD_TIME", (value) => {
        reload += value;
      });

      if (gun.gun_type!.$case === "regular") {
        reload += gun.gun_type!.value.reload;
      } else {
        reload += gun.gun_type!.value.clip_reload;
      }

      return c * reload;
    },
  },

  reloads: {
    type: CharacteristicType.NumberList,

    should_render({ gun }) {
      return gun.gun_type!.$case === "auto_reloader";
    },

    compute({ gun, characteristic, augment }) {
      if (gun.gun_type!.$case !== "auto_reloader") return [];

      const reloadCoefficient = characteristic("_reload_coefficient") as number;
      let bonus = 0;

      augment("GUN_RELOAD_TIME", (value) => {
        bonus += value;
      });

      return gun.gun_type!.value.shell_reloads.map((base) => {
        let reload = base;

        reload += bonus;

        return reload * reloadCoefficient;
      });
    },
  },

  intra_clip: {
    type: CharacteristicType.Number,

    should_render({ gun }) {
      return gun.gun_type!.$case !== "regular";
    },

    compute({ gun, script }) {
      if (gun.gun_type!.$case === "regular") return 0;

      let c = 1;

      script(DuelSide.Protagonist, "NewAutoloader", (effect) => {
        c = effect.clipReloadTimeFactor;
      });

      return c * gun.gun_type!.value.intra_clip;
    },
  },

  // time per shot when continuously firing the fastest shell of an auto reloader
  _optimal_shell_cycle: {
    type: CharacteristicType.Number,

    compute({ gun, characteristic }) {
      if (gun.gun_type!.$case !== "auto_reloader") return 0;

      const intraClip = characteristic("intra_clip") as number;
      const reloads = characteristic("reloads") as number[];

      return Math.min(
        ...reloads.map((reload, index) => reload + (index > 0 ? intraClip : 0)),
      );
    },
  },

  dpm: {
    type: CharacteristicType.Number,

    compute({ gun, characteristic }): number {
      const alpha = characteristic("damage") as number;

      let dps: number;

      if (gun.gun_type!.$case === "regular") {
        const reload = characteristic("reload") as number;
        dps = alpha / reload;
      } else if (gun.gun_type!.$case === "auto_loader") {
        const damage = alpha * gun.gun_type!.value.shell_count;

        const intraClip = characteristic("intra_clip") as number;
        let time = characteristic("reload") as number;

        if (gun.burst) {
          time +=
            (gun.gun_type!.value.shell_count / gun.burst.count - 1) * intraClip;

          time +=
            (gun.gun_type!.value.shell_count / gun.burst.count) *
            (gun.burst.count - 1) *
            gun.burst.interval;
        } else {
          time += (gun.gun_type!.value.shell_count - 1) * intraClip;
        }

        dps = damage / time;
      } else {
        dps = alpha / (characteristic("_optimal_shell_cycle") as number);
      }

      return dps * 60;
    },
  },

  dpm_peekaboo: {
    type: CharacteristicType.Number,

    should_render({ gun }) {
      return gun.gun_type!.$case === "regular";
    },

    compute({ characteristic }): number {
      const damage = characteristic("damage") as number;
      const reload = characteristic("reload") as number;

      return damage * (60 / Math.max(reload, PEEKABOO_MIN_CYCLE));
    },
  },

  dpm_effective: {
    type: CharacteristicType.Number,

    should_render({ gun }) {
      return gun.gun_type!.$case === "auto_reloader";
    },

    compute({ characteristic }): number {
      const damage = characteristic("damage") as number;
      const reloads = characteristic("reloads") as number[];
      const intraClip = characteristic("intra_clip") as number;

      // dump every other shell at the intra clip rate, spend the rest of the
      // minute cycling the optimal shell; ordering doesn't change the total
      const rest = reloads.length - 1;
      const cycle = characteristic("_optimal_shell_cycle") as number;

      let dpm = damage * rest;

      dpm += (damage * (60 - rest * intraClip)) / cycle;

      return dpm;
    },
  },

  // damage rolls within +-25% unless tungsten tips raise the lower end
  _damage_spread: {
    type: CharacteristicType.Interval,

    compute({ script }) {
      let low = 0.75;
      let high = 1.25;

      script(DuelSide.Protagonist, "TungstenTip", (effect) => {
        low += effect.minDamageFactor;
        high += effect.maxDamageFactor;
      });

      return [low, high] satisfies Vector2Tuple;
    },
  },

  damage_range: {
    type: CharacteristicType.Interval,

    compute({ characteristic }): Vector2Tuple {
      const [low, high] = characteristic("_damage_spread") as Vector2Tuple;

      // damage already folds in the average of the spread
      const base = (characteristic("damage") as number) / ((low + high) / 2);

      return [base * low, base * high];
    },
  },

  module_damage: {
    type: CharacteristicType.Number,
    compute({ shell, characteristic }): number {
      const c = characteristic("_average_damage_factor") as number;

      return c * shell.module_damage;
    },
  },

  module_damage_range: {
    type: CharacteristicType.Interval,

    compute({ characteristic }): Vector2Tuple {
      const [low, high] = characteristic("_damage_spread") as Vector2Tuple;
      const base =
        (characteristic("module_damage") as number) / ((low + high) / 2);

      return [base * low, base * high];
    },
  },

  clip_size: {
    type: CharacteristicType.Number,

    should_render({ gun }) {
      return gun.gun_type!.$case !== "regular";
    },

    compute({ gun }) {
      if (gun.gun_type!.$case === "regular") return 1;
      return gun.gun_type!.value.shell_count;
    },
  },

  clipping_potential: {
    type: CharacteristicType.Number,

    should_render({ gun }) {
      return gun.gun_type!.$case !== "regular";
    },

    compute({ characteristic }): number {
      const clipSize = characteristic("clip_size") as number;
      const damage = characteristic("damage") as number;

      return clipSize * damage;
    },
  },

  /**
   * 1-indexed so that it can be rendered as-is
   */
  optimal_shell: {
    type: CharacteristicType.Number,

    should_render({ gun }) {
      return gun.gun_type!.$case === "auto_reloader";
    },

    compute({ characteristic }): number {
      const reloads = characteristic("reloads") as number[];
      const intraClip = characteristic("intra_clip") as number;

      let best = 0;
      let bestTime = Infinity;

      reloads.forEach((reload, index) => {
        const time = reload + (index > 0 ? intraClip : 0);

        if (time < bestTime) {
          best = index;
          bestTime = time;
        }
      });

      return best + 1;
    },
  },

  burst_size: {
    type: CharacteristicType.Number,

    should_render({ gun }) {
      return gun.burst !== undefined;
    },

    compute({ gun }) {
      return gun.burst!.count;
    },
  },

  intra_burst: {
    type: CharacteristicType.Number,

    should_render({ gun }) {
      return gun.burst !== undefined;
    },

    compute({ gun }) {
      return gun.burst!.interval;
    },
  },

  penetration: {
    type: CharacteristicType.Number,

    compute({ shell, environment, equalizer, script, shellAugment }) {
      let c = 1;

      script(DuelSide.Protagonist, "CalibratedShells", (effect) => {
        c +=
          effect.piercingFactors![blitzkitToBlitzShellKind[shell.type]] / 100;
      });

      script(DuelSide.Antagonist, "ImprovedBattleCompartment", (effect) => {
        if (!isLargeHighExplosive(shell)) return;
        c *= effect.largeCaliberHighExplosivePiercingFactor ?? 1;
      });

      if (environment.equalize) c *= equalizer.penetration;

      let penetration = shell.penetration!.near;

      shellAugment("SHELL_PIERCING_POWER_100", (value) => {
        penetration += value;
      });

      return c * penetration;
    },
  },

  penetration_loss_by_500m: {
    type: CharacteristicType.Number,

    compute({ shell, script, shellAugment }) {
      let c = 1;

      script(DuelSide.Protagonist, "StaticMiscAttrsModifier", (effect) => {
        c += effect.bonusValues!.piercingPenaltyFactor500m / 100;
      });

      let near = shell.penetration!.near;
      let far = shell.penetration!.far;

      shellAugment("SHELL_PIERCING_POWER_100", (value) => {
        near += value;
      });
      shellAugment("SHELL_PIERCING_POWER_500", (value) => {
        far += value;
      });

      const loss = (near - far) / near;

      return 100 * c * loss;
    },
  },

  penetration_at_500m: {
    type: CharacteristicType.Number,

    compute({ characteristic }) {
      const penetration = characteristic("penetration") as number;
      const loss = characteristic("penetration_loss_by_500m") as number;

      return penetration * (1 - loss / 100);
    },
  },

  penetration_loss_after_ricochet: {
    type: CharacteristicType.Number,

    should_render({ shell }) {
      return !isExplosive(shell.type);
    },

    compute() {
      return 25;
    },
  },

  shell_velocity: {
    type: CharacteristicType.Number,

    compute({ shell, script, shellAugment }) {
      let c = 1;

      script(DuelSide.Protagonist, "StaticMiscAttrsModifier", (effect) => {
        c += effect.bonusValues!.projectileSpeedFactor / 100;
      });

      script(DuelSide.Protagonist, "GunPowder", (effect) => {
        c += effect.bonusValues!.projectileSpeedFactor / 100;
      });

      let velocity = shell.velocity;

      shellAugment("SHELL_SPEED", (value) => {
        velocity += value;
      });

      return c * velocity;
    },
  },

  shell_range: {
    type: CharacteristicType.Number,

    compute({ shell }) {
      return shell.range;
    },
  },

  shell_capacity: {
    type: CharacteristicType.Number,

    compute({ gun }) {
      return gun.shell_capacity;
    },
  },

  caliber: {
    type: CharacteristicType.Number,

    compute({ shell }) {
      return shell.caliber;
    },
  },

  ricochet: {
    type: CharacteristicType.Number,

    should_render({ shell }) {
      return !isExplosive(shell.type);
    },

    compute({ shell }) {
      return shell.ricochet ?? 0;
    },
  },

  normalization: {
    type: CharacteristicType.Number,

    should_render({ shell }) {
      return !isExplosive(shell.type);
    },

    compute({ shell }) {
      return shell.normalization ?? 0;
    },
  },

  explosion_radius: {
    type: CharacteristicType.Number,

    should_render({ shell }) {
      return shell.explosion_radius !== undefined;
    },

    compute({ shell }) {
      return shell.explosion_radius!;
    },
  },

  speed_top: {
    type: CharacteristicType.Number,
    compute({ tank, script, augment }) {
      let speed = tank.speed_forwards;
      let factor = 1;

      augment("FORWARD_MAX_SPEED", (value) => {
        speed += value;
      });

      script(DuelSide.Protagonist, "GearOil", (effect) => {
        speed += effect.bonusValues?.fwdSpeedLimitBias ?? 0;
      });

      script(DuelSide.Protagonist, "ImprovedAfterburning", (effect) => {
        speed += effect.fwdSpeedLimitBias ?? 0;
      });

      script(DuelSide.Protagonist, "AttributesModifier", (effect) => {
        factor *= effect.attributes?.speedLimitsFactor ?? 1;
      });

      return speed * factor;
    },
  },

  speed_reverse: {
    type: CharacteristicType.Number,
    compute({ tank, script, augment }) {
      let speed = tank.speed_backwards;
      let factor = 1;

      augment("BACKWARD_MAX_SPEED", (value) => {
        speed += value;
      });

      script(DuelSide.Protagonist, "GearOil", (effect) => {
        speed += effect.bonusValues?.bkwdSpeedLimitBias ?? 0;
      });

      script(DuelSide.Protagonist, "ImprovedAfterburning", (effect) => {
        speed += effect.bkwdSpeedLimitBias ?? 0;
      });

      script(DuelSide.Protagonist, "AttributesModifier", (effect) => {
        factor *= effect.attributes?.speedLimitsFactor ?? 1;
      });

      return speed * factor;
    },
  },

  _stabilizer_coefficient: {
    type: CharacteristicType.Number,
    compute({ script }) {
      let coefficient = 0;

      script(
        DuelSide.Protagonist,
        "miscAttrs/additiveShotDispersionFactor",
        (effect) => {
          coefficient += effect.bonusValues!.percent / 100;
        },
      );

      return coefficient;
    },
  },

  aim_time: {
    type: CharacteristicType.Number,
    compute({
      tank,
      gun,
      turret,
      track,
      degressive,
      script,
      augment,
      characteristic,
    }): number {
      /*
      Mirrors how the game computes aim time in the hangar, except for F, which
      the game only applies in battle.

      T = F × (A × C) × ln(√(1 + k² × S)) / (1 − p/100)

      S = (turret rotation speed × turret dispersion factor)²
        + (hull rotation speed × hull dispersion factor)²
        + (min(top speed, 30) × movement dispersion factor)²
      Augments change the three dispersion factors and the top speed, but the
      turret and hull rotation speeds stay raw. Equipment and engine modifiers
      do not affect the top speed here.
      A: the gun’s raw aimingTime—the time for the reticle to shrink by a factor of e ≈ 2.718.
      C: gunner degressive crew factor (the reciprocal of the game's gunner value, which divides the time).
      k: stabilization multiplier; normally 1, reduced by the stabilizer.
      p: signed aiming-drive modifier. For −12%, the displayed time is divided by 1.12, reducing it by approximately 10.7%.
      F: aiming time factor of the FireControlSystem consumable.
      */

      let turretDispersion = gun.dispersion_traverse;
      let hullDispersion = track.dispersion_traverse;
      let movementDispersion = track.dispersion_move;
      let topSpeed = tank.speed_forwards;

      augment("DISPERSION_TURRET_ROTATION_FACTOR", (value) => {
        turretDispersion *= value;
      });
      augment("DISPERSION_VEHICLE_ROTATION_FACTOR", (value) => {
        hullDispersion *= value;
      });
      augment("DISPERSION_VEHICLE_MOVEMENT_FACTOR", (value) => {
        movementDispersion *= value;
      });
      augment("FORWARD_MAX_SPEED", (value) => {
        topSpeed += value;
      });

      const S =
        (turret.traverse_speed * turretDispersion) ** 2 +
        (track.traverse_speed * hullDispersion) ** 2 +
        (Math.min(topSpeed, 30) * movementDispersion) ** 2;

      const A = gun.aim_time;
      const C = degressive("gunner");
      const k = 1 + (characteristic("_stabilizer_coefficient") as number);

      let p = 0;

      script(
        DuelSide.Protagonist,
        "miscAttrs/gunAimingTimeFactor",
        (effect) => {
          p += effect.bonusValues!.percent / 100;
        },
      );

      let F = 1;

      script(DuelSide.Protagonist, "FireControlSystem", (effect) => {
        F *= effect.aimingTimeFactor;
      });

      const T = (F * A * C * Math.log(Math.sqrt(1 + k ** 2 * S))) / (1 - p);

      return T;
    },
  },

  dispersion: {
    type: CharacteristicType.Number,
    compute({ gun, degressive, script, augment }) {
      let coefficient = 1;

      augment("DISPERSION_ANGLE_FACTOR_BONUS", (value) => {
        coefficient += value;
      });

      script(
        DuelSide.Protagonist,
        "miscAttrs/shotDispersionAngleFactor",
        (effect) => {
          coefficient += effect.bonusValues!.percent / 100;
        },
      );

      script(DuelSide.Protagonist, "FireControlSystem", (effect) => {
        coefficient *= effect.shotDispersionAngleFactor;
      });

      return gun.dispersion_base * degressive("gunner") * coefficient;
    },
  },

  _camouflage_bonus: {
    type: CharacteristicType.Number,
    compute({ tank, state }) {
      if (!state.camouflage) return 0;

      switch (tank.class) {
        case TankClass.TANK_CLASS_TANK_DESTROYER:
          return 0.04;
        case TankClass.TANK_CLASS_HEAVY:
          return 0.03;
        default:
          return 0.02;
      }
    },
  },

  _camouflage_net_bonus_still: {
    type: CharacteristicType.Number,
    compute({ tank, script }) {
      let bonus = 0;

      script(DuelSide.Protagonist, "CamouflageNet", (effect) => {
        const base = effect.bonus?.[tankClassToBlitzTankClass[tank.class]] ?? 0;

        bonus += base * (effect.activateBonusFactor ?? 1);
      });

      return bonus;
    },
  },

  _camouflage_net_bonus_moving: {
    type: CharacteristicType.Number,
    compute({ tank, script }) {
      let bonus = 0;

      script(DuelSide.Protagonist, "CamouflageNet", (effect) => {
        const base = effect.bonus?.[tankClassToBlitzTankClass[tank.class]] ?? 0;

        bonus += base * 1;
      });

      return bonus;
    },
  },

  dispersion_moving: {
    type: CharacteristicType.Number,
    compute(context): number {
      const skill = (context.environment.skills.smooth_driving ?? 0) / 100;

      const stabilizer = context.characteristic(
        "_stabilizer_coefficient",
      ) as number;
      let coefficient = 1;

      context.augment("DISPERSION_VEHICLE_MOVEMENT_FACTOR", (value) => {
        coefficient *= value;
      });

      coefficient *= 1 + stabilizer - skill;

      return context.track.dispersion_move * coefficient;
    },
  },

  dispersion_hull_traversing: {
    type: CharacteristicType.Number,
    compute(context): number {
      const skill = (context.environment.skills.smooth_turn ?? 0) / 100;

      const stabilizer = context.characteristic(
        "_stabilizer_coefficient",
      ) as number;
      let coefficient = 1;

      context.augment("DISPERSION_VEHICLE_ROTATION_FACTOR", (value) => {
        coefficient *= value;
      });

      coefficient *= 1 + stabilizer - skill;

      return context.track.dispersion_traverse * coefficient;
    },
  },

  dispersion_turret_traversing: {
    type: CharacteristicType.Number,
    compute(context): number {
      const skill = (2 * (context.environment.skills.smooth_turret ?? 0)) / 100;

      const stabilizer = context.characteristic(
        "_stabilizer_coefficient",
      ) as number;
      let coefficient = 1;

      context.augment("DISPERSION_TURRET_ROTATION_FACTOR", (value) => {
        coefficient *= value;
      });

      coefficient *= 1 + stabilizer - skill;

      return context.gun.dispersion_traverse * coefficient;
    },
  },

  dispersion_after_shooting: {
    type: CharacteristicType.Number,
    compute(context): number {
      const skill = (context.environment.skills.soft_recoil ?? 0) / 100;

      const stabilizer = context.characteristic(
        "_stabilizer_coefficient",
      ) as number;
      const coefficient = 1 + stabilizer - skill;

      return context.gun.dispersion_shot * coefficient;
    },
  },

  dispersion_gun_damaged: {
    type: CharacteristicType.Number,
    compute(context): number {
      const stabilizer = context.characteristic(
        "_stabilizer_coefficient",
      ) as number;
      const coefficient = 1 + stabilizer;

      return context.gun.dispersion_damaged * coefficient;
    },
  },

  dispersion_angle: {
    type: CharacteristicType.Number,
    compute({ characteristic }) {
      // Dispersion is the radius of the circle at 100 m
      const dispersion = characteristic("dispersion") as number;

      return Math.atan(dispersion / 100) * (180 / Math.PI);
    },
  },

  _pitch_limit_down_bonus: {
    type: CharacteristicType.Number,
    compute({ script, augment }) {
      let bonus = 0;

      augment("PITCH_LIMIT_DOWN", (value) => {
        bonus += value;
      });

      script(DuelSide.Protagonist, "ImprovedPitchLimitsSystem", (effect) => {
        bonus += effect.bonusValues?.lowerPitchLimitIncrease ?? 0;
      });

      return bonus;
    },
  },

  _pitch_limit_up_bonus: {
    type: CharacteristicType.Number,
    compute({ script, augment }) {
      let bonus = 0;

      augment("PITCH_LIMIT_UP", (value) => {
        bonus += value;
      });

      script(DuelSide.Protagonist, "ImprovedPitchLimitsSystem", (effect) => {
        bonus += effect.bonusValues?.upperPitchLimitIncrease ?? 0;
      });

      return bonus;
    },
  },

  gun_depression: {
    type: CharacteristicType.Number,
    compute({ state, turret, gun, characteristic }): number {
      const turretModel = state.model.turrets[turret.id];
      const gunModel = turretModel.guns[gun.id];
      let depression = gunModel.pitch!.max;

      depression += state.model.initial_turret_rotation?.pitch ?? 0;
      depression += characteristic("_pitch_limit_down_bonus") as number;

      return depression;
    },
  },

  gun_elevation: {
    type: CharacteristicType.Number,
    compute({ state, turret, gun, characteristic }): number {
      const turretModel = state.model.turrets[turret.id];
      const gunModel = turretModel.guns[gun.id];
      let elevation = -gunModel.pitch!.min;

      elevation -= state.model.initial_turret_rotation?.pitch ?? 0;
      elevation += characteristic("_pitch_limit_up_bonus") as number;

      return elevation;
    },
  },

  gun_frontal_depression: {
    type: CharacteristicType.Number,
    should_render({ state, turret, gun }) {
      return (
        state.model.turrets[turret.id].guns[gun.id].pitch!.front !== undefined
      );
    },
    compute({ state, turret, gun }) {
      return state.model.turrets[turret.id].guns[gun.id].pitch!.front!.max;
    },
  },

  gun_frontal_elevation: {
    type: CharacteristicType.Number,
    should_render({ state, turret, gun }) {
      return (
        state.model.turrets[turret.id].guns[gun.id].pitch!.front !== undefined
      );
    },
    compute({ state, turret, gun, characteristic }): number {
      const gunModel = state.model.turrets[turret.id].guns[gun.id];
      let elevation = -gunModel.pitch!.front!.min;

      elevation += characteristic("_pitch_limit_up_bonus") as number;

      return elevation;
    },
  },

  gun_rear_depression: {
    type: CharacteristicType.Number,
    should_render({ state, turret, gun }) {
      return (
        state.model.turrets[turret.id].guns[gun.id].pitch!.back !== undefined
      );
    },
    compute({ state, turret, gun }) {
      return state.model.turrets[turret.id].guns[gun.id].pitch!.back!.max;
    },
  },

  gun_rear_elevation: {
    type: CharacteristicType.Number,
    should_render({ state, turret, gun }) {
      return (
        state.model.turrets[turret.id].guns[gun.id].pitch!.back !== undefined
      );
    },
    compute({ state, turret, gun, characteristic }): number {
      const gunModel = state.model.turrets[turret.id].guns[gun.id];
      let elevation = -gunModel.pitch!.back!.min;

      elevation += characteristic("_pitch_limit_up_bonus") as number;

      return elevation;
    },
  },

  azimuth_left: {
    type: CharacteristicType.Number,
    should_render({ state, turret }) {
      return state.model.turrets[turret.id].yaw !== undefined;
    },
    compute({ state, turret }) {
      return -state.model.turrets[turret.id].yaw!.min;
    },
  },

  azimuth_right: {
    type: CharacteristicType.Number,
    should_render({ state, turret }) {
      return state.model.turrets[turret.id].yaw !== undefined;
    },
    compute({ state, turret }) {
      return state.model.turrets[turret.id].yaw!.max;
    },
  },

  weight: {
    type: CharacteristicType.Number,
    compute({ tank, engine, track, turret, gun }) {
      let weight = tank.hull!.weight;

      weight += engine.weight;
      weight += track.weight;
      weight += turret.weight;
      weight += gun.weight;

      return weight / 1000;
    },
  },

  _engine_power_coefficient: {
    type: CharacteristicType.Number,
    compute({ tank, script }) {
      let coefficient = 1;

      const tankClass = tankClassToBlitzTankClass[tank.class];

      script(DuelSide.Protagonist, "RecycledEngine", (effect) => {
        coefficient +=
          (effect.enginePowerPercentageBonus?.[tankClass] ?? 0) / 100;
      });

      script(DuelSide.Protagonist, "Afterburning", (effect) => {
        coefficient += (effect.bonusValues?.enginePowerIncrease ?? 0) / 100;
      });

      script(DuelSide.Protagonist, "ImprovedAfterburning", (effect) => {
        coefficient += (effect.enginePowerIncrease ?? 1) - 1;
      });

      script(DuelSide.Protagonist, "Fuel", (effect) => {
        coefficient += (effect.bonusValues?.enginePowerIncrease ?? 0) / 100;
      });

      script(DuelSide.Protagonist, "GearOil", (effect) => {
        coefficient += (effect.bonusValues?.enginePowerIncrease ?? 0) / 100;
      });

      script(DuelSide.Protagonist, "AttributesModifier", (effect) => {
        coefficient *= effect.attributes?.enginePowerFactor ?? 1;
      });

      return coefficient;
    },
  },

  engine_power: {
    type: CharacteristicType.Number,
    // explicit return type breaks the circular inference through characteristic()
    compute({ engine, characteristic, augment }): number {
      const coefficient = characteristic("_engine_power_coefficient") as number;
      let power = engine.power;

      augment("ENGINE_POWER", (value) => {
        power += value;
      });

      return power * coefficient;
    },
  },

  power_to_weight: {
    type: CharacteristicType.Number,
    compute({ characteristic }): number {
      const enginePower = characteristic("engine_power") as number;
      const weight = characteristic("weight") as number;

      return enginePower / weight;
    },
  },

  // brake_force: unavailable,

  terrain_coefficient_raw_hard: {
    type: CharacteristicType.Number,
    compute({ track, degressive, script }) {
      return rawTerrainCoefficient(
        track.resistance_hard,
        "firmGroundPassabilityIncrease",
        degressive("driver"),
        script,
      );
    },
  },

  terrain_coefficient_hard: {
    type: CharacteristicType.Number,
    compute({ characteristic }): number {
      const raw = characteristic("terrain_coefficient_raw_hard") as number;
      return 100 / raw;
    },
  },

  terrain_coefficient_raw_medium: {
    type: CharacteristicType.Number,
    compute({ track, degressive, script }) {
      return rawTerrainCoefficient(
        track.resistance_medium,
        "mediumGroundPassabilityIncrease",
        degressive("driver"),
        script,
      );
    },
  },

  terrain_coefficient_medium: {
    type: CharacteristicType.Number,
    compute({ characteristic }): number {
      const raw = characteristic("terrain_coefficient_raw_medium") as number;
      return 100 / raw;
    },
  },

  terrain_coefficient_raw_soft: {
    type: CharacteristicType.Number,
    compute({ track, degressive, script }) {
      return rawTerrainCoefficient(
        track.resistance_soft,
        "softGroundPassabilityIncrease",
        degressive("driver"),
        script,
      );
    },
  },

  terrain_coefficient_soft: {
    type: CharacteristicType.Number,
    compute({ characteristic }): number {
      const raw = characteristic("terrain_coefficient_raw_soft") as number;
      return 100 / raw;
    },
  },

  power_to_weight_hard: {
    type: CharacteristicType.Number,
    compute({ characteristic }): number {
      const powerToWeight = characteristic("power_to_weight") as number;
      const raw = characteristic("terrain_coefficient_raw_hard") as number;

      return powerToWeight / raw;
    },
  },

  power_to_weight_medium: {
    type: CharacteristicType.Number,
    compute({ characteristic }): number {
      const powerToWeight = characteristic("power_to_weight") as number;
      const raw = characteristic("terrain_coefficient_raw_medium") as number;

      return powerToWeight / raw;
    },
  },

  power_to_weight_soft: {
    type: CharacteristicType.Number,
    compute({ characteristic }): number {
      const powerToWeight = characteristic("power_to_weight") as number;
      const raw = characteristic("terrain_coefficient_raw_soft") as number;

      return powerToWeight / raw;
    },
  },

  hull_traverse_speed: {
    type: CharacteristicType.Number,
    compute(context): number {
      return hullTraverseSpeed(context);
    },
  },

  // Relative to the unmodified hard resistance, the best a track can do
  hull_traverse_speed_hard: {
    type: CharacteristicType.Number,
    compute({ track, characteristic }): number {
      const speed = characteristic("hull_traverse_speed") as number;
      const raw = characteristic("terrain_coefficient_raw_hard") as number;

      return speed * (track.resistance_hard / raw);
    },
  },

  hull_traverse_speed_medium: {
    type: CharacteristicType.Number,
    compute({ track, characteristic }): number {
      const speed = characteristic("hull_traverse_speed") as number;
      const raw = characteristic("terrain_coefficient_raw_medium") as number;

      return speed * (track.resistance_hard / raw);
    },
  },

  hull_traverse_speed_soft: {
    type: CharacteristicType.Number,
    compute({ track, characteristic }): number {
      const speed = characteristic("hull_traverse_speed") as number;
      const raw = characteristic("terrain_coefficient_raw_soft") as number;

      return speed * (track.resistance_hard / raw);
    },
  },

  _fuel_traverse_bonus: {
    type: CharacteristicType.Number,
    compute({ script }) {
      let bonus = 0;

      script(DuelSide.Protagonist, "Fuel", (effect) => {
        bonus += (effect.bonusValues?.turretRotationSpeedIncrease ?? 0) / 100;
      });

      return bonus;
    },
  },

  turret_traverse_speed: {
    type: CharacteristicType.Number,
    compute({ turret, progressive, characteristic, augment }): number {
      let c = 1 + (characteristic("_fuel_traverse_bonus") as number);

      augment("TURRET_ROTATION_SPEED_FACTOR_BONUS", (value) => {
        c += value;
      });

      return turret.traverse_speed * c * progressive("gunner");
    },
  },

  gun_traverse_speed: {
    type: CharacteristicType.Number,
    compute({ gun, progressive, characteristic }): number {
      const c = 1 + (characteristic("_fuel_traverse_bonus") as number);

      return gun.rotation_speed * c * progressive("gunner");
    },
  },

  health: {
    type: CharacteristicType.Number,
    compute({ tank, turret, environment, equalizer, script, augment }) {
      let c0 = 1;

      script(DuelSide.Protagonist, "SmallHPStock", (effect) => {
        c0 += effect.hpStockPercent / 100;
      });

      script(DuelSide.Protagonist, "HighQualityAssembly", (effect) => {
        c0 += effect.maxHpBonusPercent / 100;
      });

      let c1 = 1;

      if (environment.equalize) {
        c1 *= equalizer.health;
      }

      let health = tank.hull!.health;

      health += turret.health;
      augment("MAX_HEALTH", (value) => {
        health += value;
      });
      health *= c0 * c1;

      if (environment.equalize) {
        health = 50 * Math.round(health / 50);
      }

      return health;
    },
  },

  fire_chance: {
    type: CharacteristicType.Number,
    compute({ engine, script, augment }) {
      // Augments are a fraction of the chance, not points of it
      let c = 1;

      augment("FIRE_START_CHANCE", (value) => {
        c += value;
      });

      script(DuelSide.Protagonist, "SafetySet", (effect) => {
        c -= (effect.bonusValues?.fireProtectionIncrease ?? 0) / 100;
      });

      return 100 * Math.max(0, c) * engine.fire_chance;
    },
  },

  module_repair_speed_gun: {
    type: CharacteristicType.Number,
    should_render({ gun }) {
      return gun.module_health!.regeneration_speed !== undefined;
    },
    compute(context) {
      return moduleRepairSpeed(context, context.gun.module_health!);
    },
  },

  module_repair_speed_ammo_rack: {
    type: CharacteristicType.Number,
    should_render({ tank }) {
      return tank.hull!.ammo_bay_health!.regeneration_speed !== undefined;
    },
    compute(context) {
      return moduleRepairSpeed(context, context.tank.hull!.ammo_bay_health!);
    },
  },

  module_repair_speed_track: {
    type: CharacteristicType.Number,
    should_render({ track }) {
      return track.module_health!.regeneration_speed !== undefined;
    },
    compute(context) {
      return moduleRepairSpeed(context, context.track.module_health!);
    },
  },

  module_repair_speed_fuel_tank: {
    type: CharacteristicType.Number,
    should_render({ tank }) {
      return tank.hull!.fuel_tank_health!.regeneration_speed !== undefined;
    },
    compute(context) {
      return moduleRepairSpeed(context, context.tank.hull!.fuel_tank_health!);
    },
  },

  module_repair_speed_engine: {
    type: CharacteristicType.Number,
    should_render({ engine }) {
      return engine.module_health!.regeneration_speed !== undefined;
    },
    compute(context) {
      return moduleRepairSpeed(context, context.engine.module_health!);
    },
  },

  module_repair_speed_turret_rotator: {
    type: CharacteristicType.Number,
    should_render({ turret }) {
      return turret.rotator_health!.regeneration_speed !== undefined;
    },
    compute(context) {
      return moduleRepairSpeed(context, context.turret.rotator_health!);
    },
  },

  module_repair_speed_observation_device: {
    type: CharacteristicType.Number,
    should_render({ turret }) {
      return turret.surveying_device_health!.regeneration_speed !== undefined;
    },
    compute(context) {
      return moduleRepairSpeed(
        context,
        context.turret.surveying_device_health!,
      );
    },
  },

  // Seconds until the module works again after it is destroyed
  module_repair_time_gun: {
    type: CharacteristicType.Number,
    should_render({ gun }) {
      return gun.module_health!.regeneration_speed !== undefined;
    },
    compute({ gun, characteristic }): number {
      const speed = characteristic("module_repair_speed_gun") as number;

      return gun.module_health!.functional_health! / speed;
    },
  },

  module_repair_time_track: {
    type: CharacteristicType.Number,
    should_render({ track }) {
      return track.module_health!.regeneration_speed !== undefined;
    },
    compute({ track, characteristic }): number {
      const speed = characteristic("module_repair_speed_track") as number;

      return track.module_health!.functional_health! / speed;
    },
  },

  module_repair_time_engine: {
    type: CharacteristicType.Number,
    should_render({ engine }) {
      return engine.module_health!.regeneration_speed !== undefined;
    },
    compute({ engine, characteristic }): number {
      const speed = characteristic("module_repair_speed_engine") as number;

      return engine.module_health!.functional_health! / speed;
    },
  },

  module_repair_time_turret_rotator: {
    type: CharacteristicType.Number,
    should_render({ turret }) {
      return turret.rotator_health!.regeneration_speed !== undefined;
    },
    compute({ turret, characteristic }): number {
      const speed = characteristic(
        "module_repair_speed_turret_rotator",
      ) as number;

      return turret.rotator_health!.functional_health! / speed;
    },
  },

  module_repair_time_observation_device: {
    type: CharacteristicType.Number,
    should_render({ turret }) {
      return turret.surveying_device_health!.regeneration_speed !== undefined;
    },
    compute({ turret, characteristic }): number {
      const speed = characteristic(
        "module_repair_speed_observation_device",
      ) as number;

      return turret.surveying_device_health!.functional_health! / speed;
    },
  },

  module_health_gun: {
    type: CharacteristicType.Number,
    compute(context) {
      return moduleHealth(context, ModuleExtra.Gun, context.gun.module_health!);
    },
  },

  module_health_ammo_rack: {
    type: CharacteristicType.Number,
    compute(context) {
      return moduleHealth(
        context,
        ModuleExtra.AmmoBay,
        context.tank.hull!.ammo_bay_health!,
      );
    },
  },

  // Both tracks always have the same health
  module_health_track: {
    type: CharacteristicType.Number,
    compute(context) {
      return moduleHealth(
        context,
        ModuleExtra.LeftTrack,
        context.track.module_health!,
      );
    },
  },

  module_health_fuel_tank: {
    type: CharacteristicType.Number,
    compute(context) {
      return moduleHealth(
        context,
        ModuleExtra.FuelTank,
        context.tank.hull!.fuel_tank_health!,
      );
    },
  },

  module_health_engine: {
    type: CharacteristicType.Number,
    compute(context) {
      return moduleHealth(
        context,
        ModuleExtra.Engine,
        context.engine.module_health!,
      );
    },
  },

  module_health_turret_rotator: {
    type: CharacteristicType.Number,
    compute(context) {
      return moduleHealth(
        context,
        ModuleExtra.TurretRotator,
        context.turret.rotator_health!,
      );
    },
  },

  module_health_observation_device: {
    type: CharacteristicType.Number,
    compute(context) {
      return moduleHealth(
        context,
        ModuleExtra.SurveyingDevice,
        context.turret.surveying_device_health!,
      );
    },
  },

  module_repaired_health_gun: {
    type: CharacteristicType.Number,
    compute(context): number {
      return moduleRepairedHealth(
        context,
        ModuleExtra.Gun,
        context.gun.module_health!,
        "module_health_gun",
      );
    },
  },

  module_repaired_health_ammo_rack: {
    type: CharacteristicType.Number,
    compute(context): number {
      return moduleRepairedHealth(
        context,
        ModuleExtra.AmmoBay,
        context.tank.hull!.ammo_bay_health!,
        "module_health_ammo_rack",
      );
    },
  },

  module_repaired_health_track: {
    type: CharacteristicType.Number,
    compute(context): number {
      return moduleRepairedHealth(
        context,
        ModuleExtra.LeftTrack,
        context.track.module_health!,
        "module_health_track",
      );
    },
  },

  module_repaired_health_fuel_tank: {
    type: CharacteristicType.Number,
    compute(context): number {
      return moduleRepairedHealth(
        context,
        ModuleExtra.FuelTank,
        context.tank.hull!.fuel_tank_health!,
        "module_health_fuel_tank",
      );
    },
  },

  module_repaired_health_engine: {
    type: CharacteristicType.Number,
    compute(context): number {
      return moduleRepairedHealth(
        context,
        ModuleExtra.Engine,
        context.engine.module_health!,
        "module_health_engine",
      );
    },
  },

  module_repaired_health_turret_rotator: {
    type: CharacteristicType.Number,
    compute(context): number {
      return moduleRepairedHealth(
        context,
        ModuleExtra.TurretRotator,
        context.turret.rotator_health!,
        "module_health_turret_rotator",
      );
    },
  },

  module_repaired_health_observation_device: {
    type: CharacteristicType.Number,
    compute(context): number {
      return moduleRepairedHealth(
        context,
        ModuleExtra.SurveyingDevice,
        context.turret.surveying_device_health!,
        "module_health_observation_device",
      );
    },
  },

  // fire_rate: unavailable,

  ramming_resistance: {
    type: CharacteristicType.Number,
    compute({ script }) {
      let resistance = 0;

      // The protection complex shares this script but leaves the percent empty
      script(DuelSide.Protagonist, "ImprovedBattleCompartment", (effect) => {
        resistance += Number(effect.rammingAbsorptionPercent);
      });

      return resistance;
    },
  },

  crew_count: {
    type: CharacteristicType.Number,
    compute({ tank }) {
      return tank.crew.length;
    },
  },

  view_range: {
    type: CharacteristicType.Number,
    compute({ tank, turret, progressive, script }) {
      let c = 1;

      script(DuelSide.Protagonist, "CoatedOptics", (effect) => {
        c +=
          (effect.visionRadiusPercentageBonus?.[
            tankClassToBlitzTankClass[tank.class]
          ] ?? 0) / 100;
      });

      return turret.view_range * c * progressive("commander");
    },
  },

  /**
   * camouflage characteristics are stored as percentages
   */
  camouflage_still: {
    type: CharacteristicType.Number,
    compute(context): number {
      const skill = (3 * (context.environment.skills.camouflage ?? 0)) / 100;
      const c =
        1 +
        (context.characteristic("_camouflage_bonus") as number) +
        skill +
        (context.characteristic("_camouflage_net_bonus_still") as number);

      return 100 * context.tank.camouflage_still * c;
    },
  },

  camouflage_moving: {
    type: CharacteristicType.Number,
    compute(context): number {
      // light tanks retain their full camouflage while moving
      if (context.tank.class === TankClass.TANK_CLASS_LIGHT) {
        return context.characteristic("camouflage_still") as number;
      }

      const c =
        1 +
        (context.characteristic("_camouflage_bonus") as number) +
        (context.characteristic("_camouflage_net_bonus_moving") as number);

      return 100 * context.tank.camouflage_moving * c;
    },
  },

  camouflage_shooting_still: {
    type: CharacteristicType.Number,
    compute({ gun, characteristic }): number {
      return (
        gun.camouflage_loss * (characteristic("camouflage_still") as number)
      );
    },
  },

  camouflage_shooting_moving: {
    type: CharacteristicType.Number,
    compute({ gun, characteristic }): number {
      return (
        gun.camouflage_loss * (characteristic("camouflage_moving") as number)
      );
    },
  },

  camouflage_on_fire: {
    type: CharacteristicType.Number,
    compute({ tank, characteristic }): number {
      return (
        tank.camouflage_on_fire * (characteristic("camouflage_still") as number)
      );
    },
  },

  width: {
    type: CharacteristicType.Number,
    compute({ state, turret }) {
      const hullBounds = state.model.bounding_box!;
      const turretBounds = state.model.turrets[turret.id].bounding_box!;
      const turretOffset = state.model.turret_origin!.x;

      const left = Math.min(
        hullBounds.min!.x,
        turretOffset + turretBounds.min!.x,
      );
      const right = Math.max(
        hullBounds.max!.x,
        turretOffset + turretBounds.max!.x,
      );

      return right - left;
    },
  },

  height: {
    type: CharacteristicType.Number,
    compute({ state, turret }) {
      const hullBounds = state.model.bounding_box!;
      const turretBounds = state.model.turrets[turret.id].bounding_box!;
      const hullMin = Math.min(hullBounds.min!.z, hullBounds.max!.z);
      const hullMax = Math.max(hullBounds.min!.z, hullBounds.max!.z);
      const turretMin = turretBounds.min!.z;
      const turretMax = turretBounds.max!.z;

      if (turretMin === 0 && turretMax === 0) return hullMax - hullMin;

      const offset = state.model.turret_origin!.z;
      const min = Math.min(hullMin, offset + turretMin, offset + turretMax);
      const max = Math.max(hullMax, offset + turretMin, offset + turretMax);

      return max - min;
    },
  },

  length: {
    type: CharacteristicType.Number,
    compute({ state, turret }) {
      const hullBounds = state.model.bounding_box!;
      const turretBounds = state.model.turrets[turret.id].bounding_box!;
      const hullMin = hullBounds.min!.y;
      const hullMax = hullBounds.max!.y;
      const turretMin = turretBounds.min!.y;
      const turretMax = turretBounds.max!.y;

      if (turretMin === 0 && turretMax === 0) return hullMax - hullMin;

      const offset = state.model.turret_origin!.y;
      const min = Math.min(hullMin, offset + turretMin);
      const max = Math.max(hullMax, offset + turretMax);

      return max - min;
    },
  },

  _armor_bonus_coefficient: {
    type: CharacteristicType.Number,
    compute({ script, augment }) {
      let c0 = 1;

      script(
        DuelSide.Protagonist,
        "miscAttrs/armorHomogenizationFactor",
        (effect) => {
          c0 += effect.bonusValues!.percent / 100;
        },
      );

      let c1 = 1;

      augment("ARMOR_HOMOGENIZATION_FACTOR_BONUS", (value) => {
        c1 += value;
      });

      return c0 * c1;
    },
  },

  _armor_thickness_coefficient: {
    type: CharacteristicType.Number,
    compute({ environment, equalizer, characteristic }): number {
      let c = characteristic("_armor_bonus_coefficient") as number;

      if (environment.equalize) c *= equalizer.armor;

      return c;
    },
  },

  armor_bonus: {
    type: CharacteristicType.Number,
    compute({ characteristic }): number {
      return 100 * ((characteristic("_armor_bonus_coefficient") as number) - 1);
    },
  },

  protection_crew: {
    type: CharacteristicType.Number,
    compute({ script }) {
      let c = 1;

      // Improved modules share this script but leave the chances empty
      script(DuelSide.Protagonist, "ImprovedBattleCompartment", (effect) => {
        c *= effect.chancesToHit?.crew ?? 1;
      });

      script(DuelSide.Protagonist, "SafetySet", (effect) => {
        c *= effect.bonusValues!.crewChanceToHitFactor;
      });

      return 100 * (1 - c);
    },
  },

  protection_engine: {
    type: CharacteristicType.Number,
    compute(context) {
      return moduleProtection(context, ModuleExtra.Engine);
    },
  },

  protection_ammo_rack: {
    type: CharacteristicType.Number,
    compute(context) {
      return moduleProtection(context, ModuleExtra.AmmoBay);
    },
  },

  damage_reduction_non_he: {
    type: CharacteristicType.Number,
    compute({ script }) {
      const c = incomingDamageCoefficient(
        script,
        DuelSide.Protagonist,
        IncomingShellKind.NonHighExplosive,
      );

      return 100 * (1 - c);
    },
  },

  damage_reduction_he: {
    type: CharacteristicType.Number,
    compute({ script }) {
      const c = incomingDamageCoefficient(
        script,
        DuelSide.Protagonist,
        IncomingShellKind.HighExplosive,
      );

      return 100 * (1 - c);
    },
  },

  damage_reduction_he_large: {
    type: CharacteristicType.Number,
    compute({ script }) {
      const c = incomingDamageCoefficient(
        script,
        DuelSide.Protagonist,
        IncomingShellKind.LargeHighExplosive,
      );

      return 100 * (1 - c);
    },
  },

  penetration_reduction_he_large: {
    type: CharacteristicType.Number,
    compute({ script }) {
      let c = 1;

      // Only the enhanced version of the defense system has this factor
      script(DuelSide.Protagonist, "ImprovedBattleCompartment", (effect) => {
        c *= effect.largeCaliberHighExplosivePiercingFactor ?? 1;
      });

      return 100 * (1 - c);
    },
  },

  consumables_duration: {
    type: CharacteristicType.Number,
    compute({ script }) {
      let c = 1;

      script(
        DuelSide.Protagonist,
        "miscAttrs/equipmentDurationFactor",
        (effect) => {
          c += effect.bonusValues!.percent / 100;
        },
      );

      return 100 * c;
    },
  },

  consumables_cooldown: {
    type: CharacteristicType.Number,
    compute({ script }) {
      let c = 1;

      script(DuelSide.Protagonist, "StaticAdditiveDevice", (effect) => {
        if (effect.attribute !== "miscAttrs/equipmentReloadBoost") return;

        c -= effect.bonusValues!.value;
      });

      return 100 * c;
    },
  },

  // Abilities. A tank only gets the ones it has, which is whether the
  // protagonist carries the ability's script
  steady_aim_system_duration: {
    type: CharacteristicType.Number,
    should_render: ({ hasScript }) => hasScript("SteadyAimSystem"),

    compute({ script, augment }) {
      let duration = 0;

      script(DuelSide.Protagonist, "SteadyAimSystem", (effect) => {
        duration += effect.duration ?? 0;
      });

      augment("SAS_DURATION", (value) => {
        duration += value;
      });

      return duration;
    },
  },

  steady_aim_system_aiming_speed: {
    type: CharacteristicType.Number,
    should_render: ({ hasScript }) => hasScript("SteadyAimSystem"),

    compute({ script, augment }) {
      let speed = 0;

      script(DuelSide.Protagonist, "SteadyAimSystem", (effect) => {
        speed += effect.aimingSpeed ?? 0;
      });

      augment("SAS_AIMING_SPEED", (value) => {
        speed += value;
      });

      return speed * 100;
    },
  },

  steady_aim_system_dispersion: {
    type: CharacteristicType.Number,
    should_render: ({ hasScript }) => hasScript("SteadyAimSystem"),

    compute({ script, augment }) {
      let dispersion = 0;

      script(DuelSide.Protagonist, "SteadyAimSystem", (effect) => {
        dispersion += effect.gunDispersionModifier ?? 0;
      });

      augment("SAS_GUN_DISPERSION", (value) => {
        dispersion += value;
      });

      return dispersion * 100;
    },
  },

  steady_aim_system_activation_condition: {
    type: CharacteristicType.Enum,
    should_render: ({ hasScript }) => hasScript("SteadyAimSystem"),

    compute({ script, augment }) {
      let onHit = false;

      script(DuelSide.Protagonist, "SteadyAimSystem", (effect) => {
        onHit = effect.activateWithoutDamage === true;
      });

      augment("SAS_ALLOW_ACTIVATE_ON_HIT", (value) => {
        onHit = value !== 0;
      });

      return onHit ? "on_hit" : "on_damage";
    },
  },

  burst_mode_count: {
    type: CharacteristicType.Number,
    should_render: ({ hasScript }) => hasScript("BurstMode"),

    compute({ script }) {
      let count = 0;

      script(DuelSide.Protagonist, "BurstMode", (effect) => {
        count += effect.count ?? 0;
      });

      return count;
    },
  },

  burst_mode_interval: {
    type: CharacteristicType.Number,
    should_render: ({ hasScript }) => hasScript("BurstMode"),

    compute({ script, augment }) {
      let interval = 0;

      script(DuelSide.Protagonist, "BurstMode", (effect) => {
        interval += effect.burstInterval ?? 0;
      });

      augment("BURST_MODE_INTERVAL", (value) => {
        interval += value;
      });

      return interval;
    },
  },

  burst_mode_penetrations: {
    type: CharacteristicType.Number,
    should_render: ({ hasScript }) => hasScript("BurstMode"),

    compute({ script, augment }) {
      let penetrations = 0;

      script(DuelSide.Protagonist, "BurstMode", (effect) => {
        penetrations += effect.requiredDamagingPenetrations ?? 0;
      });

      augment("BURST_MODE_REQUIRED_PENETRATIONS", (value) => {
        penetrations += value;
      });

      return penetrations;
    },
  },

  burst_mode_target_order: {
    type: CharacteristicType.Enum,
    should_render: ({ hasScript }) => hasScript("BurstMode"),

    compute({ script, augment }) {
      let order = false;

      script(DuelSide.Protagonist, "BurstMode", (effect) => {
        order = effect.targetOrder === true;
      });

      augment("BURST_MODE_TARGET_ORDER", (value) => {
        order = value !== 0;
      });

      return order ? "yes" : "no";
    },
  },

  combat_frenzy_reload_bonus: {
    type: CharacteristicType.Number,
    should_render: ({ hasScript }) => hasScript("CombatFrenzy"),

    compute({ script, augment }) {
      let bonus = 0;

      script(DuelSide.Protagonist, "CombatFrenzy", (effect) => {
        bonus += effect.reloadSpeedBonusPerStack ?? 0;
      });

      augment("COMBAT_FRENZY_RELOAD_SPEED_BONUS_PER_STACK", (value) => {
        bonus += value;
      });

      return bonus * 100;
    },
  },

  combat_frenzy_max_stacks: {
    type: CharacteristicType.Number,
    should_render: ({ hasScript }) => hasScript("CombatFrenzy"),

    compute({ script, augment }) {
      let stacks = 0;

      script(DuelSide.Protagonist, "CombatFrenzy", (effect) => {
        stacks += effect.maxStacks ?? 0;
      });

      augment("COMBAT_FRENZY_MAX_STACKS", (value) => {
        stacks += value;
      });

      return stacks;
    },
  },

  combat_frenzy_keep_stacks: {
    type: CharacteristicType.Enum,
    should_render: ({ hasScript }) => hasScript("CombatFrenzy"),

    compute({ script, augment }) {
      let keep = false;

      script(DuelSide.Protagonist, "CombatFrenzy", (effect) => {
        keep = effect.allowSwitchAfterKill === true;
      });

      augment("COMBAT_FRENZY_ALLOW_SWITCH_AFTER_KILL", (value) => {
        keep = value !== 0;
      });

      return keep ? "yes" : "no";
    },
  },

  external_ammo_module_clip_bonus: {
    type: CharacteristicType.Number,
    should_render: ({ hasScript }) => hasScript("ExternalAmmoModule"),

    compute({ script }) {
      let bonus = 0;

      script(DuelSide.Protagonist, "ExternalAmmoModule", (effect) => {
        bonus += effect.clipSizeBonus ?? 0;
      });

      return bonus;
    },
  },

  // The gun's own, unless the module changes it while it's active
  external_ammo_module_intra_clip: {
    type: CharacteristicType.Number,
    should_render: ({ hasScript }) => hasScript("ExternalAmmoModule"),

    compute({ characteristic, augment }): number {
      let intraClip = characteristic("intra_clip") as number;

      augment("EXTERNAL_AMMO_MODULE_GUN_IN_CLIP_RELOAD_TIME", (value) => {
        intraClip += value;
      });

      return intraClip;
    },
  },

  external_ammo_module_transformation: {
    type: CharacteristicType.Number,
    should_render: ({ hasScript }) => hasScript("ExternalAmmoModule"),

    compute({ script }) {
      let duration = 0;

      script(DuelSide.Protagonist, "ExternalAmmoModule", (effect) => {
        duration += effect.transformationDuration ?? 0;
      });

      return duration;
    },
  },

  external_ammo_module_timeout: {
    type: CharacteristicType.Number,
    should_render: ({ hasScript }) => hasScript("ExternalAmmoModule"),

    compute({ script }) {
      let timeout = 0;

      script(DuelSide.Protagonist, "ExternalAmmoModule", (effect) => {
        timeout += effect.transformationTimeOut ?? 0;
      });

      return timeout;
    },
  },

  external_ammo_module_activation_condition: {
    type: CharacteristicType.Enum,
    should_render: ({ hasScript }) => hasScript("ExternalAmmoModule"),

    compute({ script, augment }) {
      let onHit = false;

      script(DuelSide.Protagonist, "ExternalAmmoModule", (effect) => {
        onHit = effect.allowNonDamagingHits === true;
      });

      augment("EXTERNAL_AMMO_MODULE_ALLOW_NON_DAMAGING_HITS", (value) => {
        onHit = value !== 0;
      });

      return onHit ? "on_hit" : "on_damage";
    },
  },

  ramming_configuration_damage_bonus: {
    type: CharacteristicType.Number,
    should_render: ({ hasScript }) => hasScript("RammingConfiguration"),

    compute({ script, augment }) {
      let bonus = 0;

      script(DuelSide.Protagonist, "RammingConfiguration", (effect) => {
        bonus += effect.rammingDamageBonus ?? 0;
      });

      augment("RAMMING_CONFIGURATION_RAMMING_DAMAGE_BONUS", (value) => {
        bonus += value;
      });

      return bonus * 100;
    },
  },

  ramming_configuration_track_damage_bonus: {
    type: CharacteristicType.Number,
    should_render: ({ hasScript }) => hasScript("RammingConfiguration"),

    compute({ script, augment }) {
      let bonus = 0;

      script(DuelSide.Protagonist, "RammingConfiguration", (effect) => {
        bonus += effect.rammingTrackDamageBonus ?? 0;
      });

      augment("RAMMING_CONFIGURATION_RAMMING_TRACK_DAMAGE_BONUS", (value) => {
        bonus += value;
      });

      return bonus * 100;
    },
  },

  ramming_configuration_damage_reduction: {
    type: CharacteristicType.Number,
    should_render: ({ hasScript }) => hasScript("RammingConfiguration"),

    compute({ script, augment }) {
      let reduction = 0;

      script(DuelSide.Protagonist, "RammingConfiguration", (effect) => {
        reduction += effect.rammingDamageReduction ?? 0;
      });

      augment("RAMMING_CONFIGURATION_RAMMING_DAMAGE_REDUCTION", (value) => {
        reduction += value;
      });

      return reduction * 100;
    },
  },

  nitro_duration: {
    type: CharacteristicType.Number,
    should_render: ({ hasScript }) => hasScript("RechargeableNitro"),

    compute({ script, augment }) {
      let duration = 0;

      script(DuelSide.Protagonist, "RechargeableNitro", (effect) => {
        duration += effect.duration ?? 0;
      });

      // The augment's heating duration is taken as the nitro duration
      augment("RECHARGEABLE_NITRO_HEATING_DURATION", (value) => {
        duration += value;
      });

      return duration;
    },
  },

  nitro_cooling_duration: {
    type: CharacteristicType.Number,
    should_render: ({ hasScript }) => hasScript("RechargeableNitro"),

    compute({ script, augment }) {
      let duration = 0;

      script(DuelSide.Protagonist, "RechargeableNitro", (effect) => {
        duration += effect.coolingDuration ?? 0;
      });

      augment("RECHARGEABLE_NITRO_COOLING_DURATION", (value) => {
        duration += value;
      });

      return duration;
    },
  },

  nitro_cooldown: {
    type: CharacteristicType.Number,
    should_render: ({ hasScript }) => hasScript("RechargeableNitro"),

    compute({ script }) {
      let cooldown = 0;

      script(DuelSide.Protagonist, "RechargeableNitro", (effect) => {
        cooldown += effect.cooldown ?? 0;
      });

      return cooldown;
    },
  },

  nitro_engine_power: {
    type: CharacteristicType.Number,
    should_render: ({ hasScript }) => hasScript("RechargeableNitro"),

    compute({ script, characteristic }): number {
      let factor = 1;

      script(DuelSide.Protagonist, "RechargeableNitro", (effect) => {
        factor *= effect.enginePowerFactor ?? 1;
      });

      return (characteristic("engine_power") as number) * factor;
    },
  },

  nitro_top_speed: {
    type: CharacteristicType.Number,
    should_render: ({ hasScript }) => hasScript("RechargeableNitro"),

    compute({ script, augment, characteristic }): number {
      let factor = 1;

      script(DuelSide.Protagonist, "RechargeableNitro", (effect) => {
        factor *= effect.fwdSpeedLimitFactor ?? 1;
      });

      augment("RECHARGEABLE_NITRO_FWD_SPEED_LIMIT_FACTOR", (value) => {
        factor += value;
      });

      return (characteristic("speed_top") as number) * factor;
    },
  },

  nitro_rotation_speed: {
    type: CharacteristicType.Number,
    should_render: ({ hasScript }) => hasScript("RechargeableNitro"),

    compute({ script, augment, characteristic }): number {
      let bonus = 0;

      script(DuelSide.Protagonist, "RechargeableNitro", (effect) => {
        bonus += effect.rotationSpeedFactor ?? 0;
      });

      augment("RECHARGEABLE_NITRO_ROTATION_SPEED_FACTOR", (value) => {
        bonus += value;
      });

      return (
        (characteristic("hull_traverse_speed_medium") as number) * (1 + bonus)
      );
    },
  },

  shell_overheat_boost: {
    type: CharacteristicType.Number,
    should_render: ({ hasScript }) => hasScript("ShellOverheat"),

    compute({ script, augment }) {
      let boost = 0;

      script(DuelSide.Protagonist, "ShellOverheat", (effect) => {
        boost += effect.maxBoostToMinimumAlpha ?? 0;
      });

      augment("SHELL_OVERHEAT_MIN_ALPHA_BOOST", (value) => {
        boost += value;
      });

      return boost * 100;
    },
  },

  shell_overheat_charge_time: {
    type: CharacteristicType.Number,
    should_render: ({ hasScript }) => hasScript("ShellOverheat"),

    compute({ script, augment }) {
      let time = 0;

      script(DuelSide.Protagonist, "ShellOverheat", (effect) => {
        time += effect.maxChargeAccumulationTimeFromStart ?? 0;
      });

      augment("SHELL_OVERHEAT_CHARGE_TIME", (value) => {
        time += value;
      });

      return time;
    },
  },

  shell_overheat_activation_delay: {
    type: CharacteristicType.Number,
    should_render: ({ hasScript }) => hasScript("ShellOverheat"),

    compute({ script, augment }) {
      let delay = 0;

      script(DuelSide.Protagonist, "ShellOverheat", (effect) => {
        delay += effect.chargeActivationDelay ?? 0;
      });

      augment("SHELL_OVERHEAT_ACTIVATION_DELAY", (value) => {
        delay += value;
      });

      return delay;
    },
  },

  shell_overheat_decay_time: {
    type: CharacteristicType.Number,
    should_render: ({ hasScript }) => hasScript("ShellOverheat"),

    compute({ script }) {
      let time = 0;

      script(DuelSide.Protagonist, "ShellOverheat", (effect) => {
        time += effect.decayTimeFromMaxToZero ?? 0;
      });

      return time;
    },
  },

  shell_overheat_min_speed: {
    type: CharacteristicType.Number,
    should_render: ({ hasScript }) => hasScript("ShellOverheat"),

    compute({ script }) {
      let speed = 0;

      script(DuelSide.Protagonist, "ShellOverheat", (effect) => {
        speed += effect.minSpeedForChargeAccumulation ?? 0;
      });

      return speed;
    },
  },

  shell_overheat_max_speed: {
    type: CharacteristicType.Number,
    should_render: ({ hasScript }) => hasScript("ShellOverheat"),

    compute({ script, augment }) {
      let speed = 0;

      script(DuelSide.Protagonist, "ShellOverheat", (effect) => {
        speed += effect.maxSpeedForChargeAccumulation ?? 0;
      });

      augment("SHELL_OVERHEAT_MAX_TANK_SPEED", (value) => {
        speed += value;
      });

      return speed;
    },
  },

  auxiliary_weapons_shots: {
    type: CharacteristicType.Number,
    should_render: ({ hasScript }) => hasScript("AuxilliaryWeapons"),

    compute({ script }) {
      let count = 0;

      script(DuelSide.Protagonist, "AuxilliaryWeapons", (_, gun) => {
        count += gun!.burst!.count;
      });

      return count;
    },
  },

  auxiliary_weapons_damage: {
    type: CharacteristicType.Number,
    should_render: ({ hasScript }) => hasScript("AuxilliaryWeapons"),

    compute({ script, augment }) {
      let damage = 0;

      script(DuelSide.Protagonist, "AuxilliaryWeapons", (_, gun) => {
        damage += gun!.shells[0].armor_damage;
      });

      augment("AUXILLIARY_WEAPONS_GUN_DAMAGE", (value) => {
        damage += value;
      });

      return damage;
    },
  },

  auxiliary_weapons_penetration: {
    type: CharacteristicType.Number,
    should_render: ({ hasScript }) => hasScript("AuxilliaryWeapons"),

    compute({ script }) {
      let penetration = 0;

      script(DuelSide.Protagonist, "AuxilliaryWeapons", (_, gun) => {
        penetration += gun!.shells[0].penetration!.near;
      });

      return penetration;
    },
  },

  auxiliary_weapons_shell_speed: {
    type: CharacteristicType.Number,
    should_render: ({ hasScript }) => hasScript("AuxilliaryWeapons"),

    compute({ script }) {
      let speed = 0;

      script(DuelSide.Protagonist, "AuxilliaryWeapons", (_, gun) => {
        speed += gun!.shells[0].velocity;
      });

      return speed;
    },
  },

  auxiliary_weapons_interval: {
    type: CharacteristicType.Number,
    should_render: ({ hasScript }) => hasScript("AuxilliaryWeapons"),

    compute({ script, augment }) {
      let interval = 0;

      script(DuelSide.Protagonist, "AuxilliaryWeapons", (_, gun) => {
        interval += gun!.burst!.interval;
      });

      augment("AUXILLIARY_WEAPONS_GUN_BURST_INTERVAL", (value) => {
        interval += value;
      });

      return interval;
    },
  },

  auxiliary_weapons_cooldown: {
    type: CharacteristicType.Number,
    should_render: ({ hasScript }) => hasScript("AuxilliaryWeapons"),

    compute({ script, augment }) {
      let cooldown = 0;

      script(DuelSide.Protagonist, "AuxilliaryWeapons", (_, gun) => {
        cooldown += reloadOf(gun!);
      });

      augment("AUXILLIARY_WEAPONS_GUN_RELOAD_TIME", (value) => {
        cooldown += value;
      });

      return cooldown;
    },
  },

  unguided_rocket_count: {
    type: CharacteristicType.Number,
    should_render: ({ hasScript }) => hasScript("UnguidedRocket"),

    compute({ script }) {
      let count = 0;

      script(DuelSide.Protagonist, "UnguidedRocket", (_, gun) => {
        count += shellsPerClipOf(gun!);
      });

      return count;
    },
  },

  unguided_rocket_damage: {
    type: CharacteristicType.Number,
    should_render: ({ hasScript }) => hasScript("UnguidedRocket"),

    compute({ script, augment }) {
      let damage = 0;

      script(DuelSide.Protagonist, "UnguidedRocket", (_, gun) => {
        damage += gun!.shells[0].armor_damage;
      });

      augment("UNGUIDED_ROCKET_DAMAGE", (value) => {
        damage += value;
      });

      return damage;
    },
  },

  unguided_rocket_penetration: {
    type: CharacteristicType.Number,
    should_render: ({ hasScript }) => hasScript("UnguidedRocket"),

    compute({ script }) {
      let penetration = 0;

      script(DuelSide.Protagonist, "UnguidedRocket", (_, gun) => {
        penetration += gun!.shells[0].penetration!.near;
      });

      return penetration;
    },
  },

  unguided_rocket_initial_speed: {
    type: CharacteristicType.Number,
    should_render: ({ hasScript }) => hasScript("UnguidedRocket"),

    compute({ script, augment }) {
      let speed = 0;

      script(DuelSide.Protagonist, "UnguidedRocket", (_, gun) => {
        speed += gun!.shells[0].velocity;
      });

      augment("UNGUIDED_ROCKET_INITIAL_SPEED", (value) => {
        speed += value;
      });

      return speed;
    },
  },

  unguided_rocket_acceleration: {
    type: CharacteristicType.Number,
    should_render: ({ hasScript }) => hasScript("UnguidedRocket"),

    compute({ script, augment }) {
      // Only the unguided rocket carries an acceleration, so it always exists here
      let acceleration = 0;

      script(DuelSide.Protagonist, "UnguidedRocket", (_, gun) => {
        acceleration += gun!.shells[0].acceleration!;
      });

      augment("UNGUIDED_ROCKET_ACCELERATION", (value) => {
        acceleration += value;
      });

      return acceleration;
    },
  },

  unguided_rocket_max_distance: {
    type: CharacteristicType.Number,
    should_render: ({ hasScript }) => hasScript("UnguidedRocket"),

    compute({ script }) {
      let distance = 0;

      script(DuelSide.Protagonist, "UnguidedRocket", (_, gun) => {
        distance += gun!.shells[0].range;
      });

      return distance;
    },
  },

  unguided_rocket_intra_clip: {
    type: CharacteristicType.Number,
    should_render: ({ hasScript }) => hasScript("UnguidedRocket"),

    compute({ script, augment }) {
      let reload = 0;

      script(DuelSide.Protagonist, "UnguidedRocket", (_, gun) => {
        reload += intraClipOf(gun!);
      });

      augment("UNGUIDED_ROCKET_INTERCLIP_RELOAD", (value) => {
        reload += value;
      });

      return reload;
    },
  },

  unguided_rocket_container_reload: {
    type: CharacteristicType.Number,
    should_render: ({ hasScript }) => hasScript("UnguidedRocket"),

    compute({ script, augment }) {
      let reload = 0;

      script(DuelSide.Protagonist, "UnguidedRocket", (_, gun) => {
        reload += reloadOf(gun!);
      });

      augment("UNGUIDED_ROCKET_CONTAINER_RELOAD", (value) => {
        reload += value;
      });

      return reload;
    },
  },

  // Compute time only: what the assault shells visualizer is drawn from
  _assault_distances: {
    type: CharacteristicType.NumberList,

    should_render({ gun, shell }) {
      return gun.assault_ranges?.types.includes(shell.type) === true;
    },

    compute({ gun }) {
      return gun.assault_ranges!.ranges.map(({ distance }) => distance);
    },
  },

  _assault_factors: {
    type: CharacteristicType.NumberList,

    should_render({ gun, shell }) {
      return gun.assault_ranges?.types.includes(shell.type) === true;
    },

    compute({ gun }) {
      return gun.assault_ranges!.ranges.map(({ factor }) => factor);
    },
  },
} satisfies Record<string, Characteristic>;
