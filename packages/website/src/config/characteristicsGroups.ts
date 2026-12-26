import type { CaseType } from "@blitzkit/core";
import type { GunDefinition } from "@blitzkit/protos";
import {
  CharacteristicRanking,
  type CharacteristicName,
  type CharacteristicRenderConfig,
  type CharacteristicsGroup,
} from "../types/characteristics";
import { HUMAN_BOOLEAN } from "./characteristicsPresets";

// TODO: go through the description of every equipment, provision, consumable, etc.
// and add stats for all of their effects
export const CHARACTERISTICS_GROUPS: CharacteristicsGroup[] = [
  // {
  //   group: "economics",
  //   // render: CharacteristicsGroupRender.Statistical,
  //   order: [
  //     { name: "purchase_price" },
  //     { name: "compensation" },
  //     { name: "upgrade_price" },
  //     { name: "research_level" },
  //     { name: "crew_xp_multiplier" },

  //     // TODO: investigate ATTRIBUTE_NAME_CREW_XP_MULTIPLIER
  //   ],
  // },

  // Abilities, which only show on the tanks that have them
  {
    name: "steady_aim_system",
    sortable: false,
    order: [
      {
        name: "steady_aim_system_duration",
        decimals: 1,
        units: "s",
      },
      {
        name: "steady_aim_system_aiming_speed",
        decimals: 1,
        units: "percentage",
      },
      {
        name: "steady_aim_system_dispersion",
        decimals: 1,
        units: "percentage",
      },
      {
        ...HUMAN_BOOLEAN,

        name: "steady_aim_system_activation_condition",
      },
    ],
  },

  {
    name: "burst_mode",
    sortable: false,
    order: [
      {
        name: "burst_mode_count",
        decimals: 0,
      },
      {
        name: "burst_mode_interval",
        ranking: CharacteristicRanking.LowerIsBetter,
        decimals: 1,
        units: "s",
      },
      {
        name: "burst_mode_penetrations",
        ranking: CharacteristicRanking.LowerIsBetter,
        decimals: 0,
      },
      {
        ...HUMAN_BOOLEAN,

        name: "burst_mode_target_order",
      },
    ],
  },

  {
    name: "combat_frenzy",
    sortable: false,
    order: [
      {
        name: "combat_frenzy_reload_bonus",
        decimals: 0,
        units: "percentage",
      },
      {
        name: "combat_frenzy_max_stacks",
        decimals: 0,
      },
      {
        ...HUMAN_BOOLEAN,

        name: "combat_frenzy_keep_stacks",
      },
    ],
  },

  {
    name: "external_ammo_module",
    sortable: false,
    order: [
      {
        name: "external_ammo_module_clip_bonus",
        decimals: 0,
      },
      {
        name: "external_ammo_module_intra_clip",
        ranking: CharacteristicRanking.LowerIsBetter,
        decimals: 1,
        units: "s",
      },
      {
        name: "external_ammo_module_transformation",
        ranking: CharacteristicRanking.None,
        decimals: 1,
        units: "s",
      },
      {
        name: "external_ammo_module_timeout",
        ranking: CharacteristicRanking.None,
        decimals: 1,
        units: "s",
      },
      {
        ...HUMAN_BOOLEAN,

        name: "external_ammo_module_activation_condition",
      },
    ],
  },

  {
    name: "ramming_configuration",
    sortable: false,
    order: [
      {
        name: "ramming_configuration_damage_bonus",
        decimals: 0,
        units: "percentage",
      },
      {
        name: "ramming_configuration_track_damage_bonus",
        decimals: 0,
        units: "percentage",
      },
      {
        name: "ramming_configuration_damage_reduction",
        ranking: CharacteristicRanking.LowerIsBetter,
        decimals: 0,
        units: "percentage",
      },
    ],
  },

  {
    name: "nitro",
    sortable: false,
    order: [
      {
        name: "nitro_duration",
        decimals: 1,
        units: "s",
      },
      {
        name: "nitro_cooling_duration",
        ranking: CharacteristicRanking.LowerIsBetter,
        decimals: 1,
        units: "s",
      },
      {
        name: "nitro_cooldown",
        ranking: CharacteristicRanking.LowerIsBetter,
        decimals: 1,
        units: "s",
      },
      {
        name: "nitro_engine_power",
        decimals: 0,
        units: "bhp",
      },
      {
        name: "nitro_top_speed",
        decimals: 0,
        units: "km_h",
      },
      {
        name: "nitro_rotation_speed",
        decimals: 1,
        units: "deg_s",
      },
    ],
  },

  {
    name: "shell_overheat",
    sortable: false,
    order: [
      {
        name: "shell_overheat_boost",
        decimals: 1,
        units: "percentage",
      },
      {
        name: "shell_overheat_charge_time",
        ranking: CharacteristicRanking.LowerIsBetter,
        decimals: 1,
        units: "s",
      },
      {
        name: "shell_overheat_activation_delay",
        ranking: CharacteristicRanking.LowerIsBetter,
        decimals: 1,
        units: "s",
      },
      {
        name: "shell_overheat_decay_time",
        ranking: CharacteristicRanking.None,
        decimals: 1,
        units: "s",
      },
      {
        name: "shell_overheat_min_speed",
        ranking: CharacteristicRanking.LowerIsBetter,
        decimals: 0,
        units: "km_h",
      },
      {
        name: "shell_overheat_max_speed",
        decimals: 0,
        units: "km_h",
      },
    ],
  },

  {
    name: "auxiliary_weapons",
    sortable: false,
    order: [
      { name: "auxiliary_weapons_shots", decimals: 0 },
      { name: "auxiliary_weapons_damage", decimals: 0 },
      { name: "auxiliary_weapons_penetration", decimals: 0, units: "mm" },
      { name: "auxiliary_weapons_shell_speed", decimals: 0, units: "m_s" },
      {
        name: "auxiliary_weapons_interval",
        ranking: CharacteristicRanking.LowerIsBetter,
        decimals: 2,
        units: "s",
      },
      {
        name: "auxiliary_weapons_cooldown",
        ranking: CharacteristicRanking.LowerIsBetter,
        decimals: 2,
        units: "s",
      },
    ],
  },

  {
    name: "unguided_rocket",
    sortable: false,
    order: [
      { name: "unguided_rocket_count", decimals: 0 },
      { name: "unguided_rocket_damage", decimals: 0 },
      { name: "unguided_rocket_penetration", decimals: 0, units: "mm" },
      { name: "unguided_rocket_initial_speed", decimals: 0, units: "m_s" },
      { name: "unguided_rocket_acceleration", decimals: 1, units: "m_s2" },
      { name: "unguided_rocket_max_distance", decimals: 0, units: "m" },
      {
        name: "unguided_rocket_intra_clip",
        ranking: CharacteristicRanking.LowerIsBetter,
        decimals: 1,
        units: "s",
      },
      {
        name: "unguided_rocket_container_reload",
        ranking: CharacteristicRanking.LowerIsBetter,
        decimals: 1,
        units: "s",
      },
    ],
  },

  {
    name: "assault_shells",
    sortable: false,
    order: [{ toy: "assault_shells", requires: "_assault_distances" }],
  },

  {
    name: "gun",
    shells: true,
    // render: CharacteristicsGroupRender.Statistical,
    order: [
      {
        name: "gun_type",
        render({ output, strings }) {
          return strings.common.gun_types[
            output as CaseType<GunDefinition["gun_type"]>
          ];
        },
      },
      { name: "dpm", decimals: 0, units: "hp", localize: true },
      {
        name: "dpm_effective",
        indent: true,
        decimals: 0,
        units: "hp",
        localize: true,
      },
      {
        name: "dpm_peekaboo",
        indent: true,
        decimals: 0,
        units: "hp",
        localize: true,
      },
      { name: "damage", decimals: 0, units: "hp", localize: true },
      {
        name: "damage_range",
        indent: true,
        ranking: CharacteristicRanking.None,
        decimals: 0,
        units: "hp",
        localize: true,
      },
      { name: "module_damage", decimals: 0, units: "hp", localize: true },
      {
        name: "module_damage_range",
        indent: true,
        ranking: CharacteristicRanking.None,
        decimals: 0,
        units: "hp",
        localize: true,
      },
      {
        name: "reload",
        ranking: CharacteristicRanking.LowerIsBetter,
        decimals: 1,
        units: "s",
      },
      {
        name: "reloads",
        ranking: CharacteristicRanking.LowerIsBetter,
        decimals: 1,
        units: "s",
      },

      { toy: "reload" },
    ],
  },

  {
    name: "clip",
    shells: true,
    // render: CharacteristicsGroupRender.Statistical,
    order: [
      { name: "clipping_potential", localize: true, units: "hp" },
      { name: "clip_size" },
      {
        name: "optimal_shell",
        ranking: CharacteristicRanking.None,
      },
      {
        name: "intra_clip",
        ranking: CharacteristicRanking.LowerIsBetter,
        decimals: 2,
        units: "s",
      },
      { name: "burst_size" },
      {
        name: "intra_burst",
        ranking: CharacteristicRanking.LowerIsBetter,
        decimals: 2,
        units: "s",
      },

      // TODO: investigate ATTRIBUTE_NAME_SHELLS_SLOTS
      // TODO: investigate ATTRIBUTE_NAME_RELOAD_SPEED_SCALE
      // TODO: investigate ATTRIBUTE_NAME_AVERAGE_THICKNESS
      // TODO: investigate ATTRIBUTE_NAME_TRACER_SHELLS_OBSERVATION_TIMEOUT
    ],
  },

  {
    name: "shell",
    shells: true,
    // render: CharacteristicsGroupRender.Statistical,
    order: [
      { name: "penetration", units: "mm" },
      {
        name: "penetration_at_500m",
        indent: true,
        decimals: 0,
        units: "mm",
      },
      {
        name: "penetration_loss_by_500m",
        indent: true,
        ranking: CharacteristicRanking.LowerIsBetter,
        units: "percentage",
      },
      {
        name: "penetration_loss_after_ricochet",
        indent: true,
        ranking: CharacteristicRanking.LowerIsBetter,
        units: "percentage",
      },
      { name: "shell_velocity", units: "m_s" },
      { name: "shell_range", units: "m" },
      { name: "shell_capacity" },
      { name: "caliber", units: "mm" },
      {
        name: "ricochet",
        ranking: CharacteristicRanking.None,
        units: "deg",
      },
      {
        name: "normalization",
        ranking: CharacteristicRanking.None,
        units: "deg",
      },
      {
        name: "explosion_radius",
        ranking: CharacteristicRanking.None,
        decimals: 2,
        units: "m",
      },

      { toy: "ricochet" },
    ],
  },

  {
    name: "accuracy",
    // render: CharacteristicsGroupRender.Statistical,
    order: [
      {
        name: "aim_time",
        ranking: CharacteristicRanking.LowerIsBetter,
        decimals: 2,
        units: "s",
      },
      {
        name: "dispersion",
        ranking: CharacteristicRanking.LowerIsBetter,
        decimals: 3,
        units: "m",
      },
      {
        name: "dispersion_angle",
        ranking: CharacteristicRanking.LowerIsBetter,
        decimals: 3,
        units: "deg",
      },

      { label: "dispersion_penalties" },
      {
        name: "dispersion_moving",
        indent: true,
        ranking: CharacteristicRanking.LowerIsBetter,
        decimals: 3,
        units: "plus",
      },
      {
        name: "dispersion_hull_traversing",
        indent: true,
        ranking: CharacteristicRanking.LowerIsBetter,
        decimals: 3,
        units: "plus",
      },
      {
        name: "dispersion_turret_traversing",
        indent: true,
        ranking: CharacteristicRanking.LowerIsBetter,
        decimals: 3,
        units: "plus",
      },
      {
        name: "dispersion_after_shooting",
        indent: true,
        ranking: CharacteristicRanking.LowerIsBetter,
        decimals: 3,
        units: "plus",
      },
      {
        name: "dispersion_gun_damaged",
        indent: true,
        ranking: CharacteristicRanking.LowerIsBetter,
        decimals: 1,
        units: "x",
      },

      // { toy: "aim_time" },
    ],
  },

  {
    name: "flexibility",
    // render: CharacteristicsGroupRender.Statistical,
    order: [
      { name: "gun_depression", decimals: 0, units: "deg" },
      { name: "gun_elevation", decimals: 0, units: "deg" },
      { name: "gun_frontal_depression", decimals: 1, units: "deg" },
      { name: "gun_frontal_elevation", decimals: 1, units: "deg" },
      { name: "gun_rear_depression", decimals: 1, units: "deg" },
      { name: "gun_rear_elevation", decimals: 1, units: "deg" },
      { name: "azimuth_left", decimals: 0, units: "deg" },
      { name: "azimuth_right", decimals: 0, units: "deg" },

      { toy: "flexibility" },
    ],
  },

  {
    name: "maneuverability",
    // render: CharacteristicsGroupRender.Statistical,
    order: [
      { name: "speed_top", units: "km_h" },
      { name: "speed_reverse", units: "km_h" },

      {
        name: "weight",
        ranking: CharacteristicRanking.LowerIsBetter,
        decimals: 1,
        units: "t",
      },
      { name: "engine_power", units: "bhp" },
      { name: "power_to_weight", decimals: 1, units: "bhp_t" },
      // { name: "brake_force", decimals: 1, units: "kN" },
      { name: "hull_traverse_speed", units: "deg_s" },
      { name: "turret_traverse_speed", units: "deg_s" },
      { name: "gun_traverse_speed", units: "deg_s" },

      { toy: "traverse" },

      // TODO: investigate ATTRIBUTE_NAME_RESERVE_TRACK_BACKWARD_SPEED
    ],
  },

  {
    name: "terrain",
    order: [
      { label: "power_to_weight_on_terrain" },
      {
        name: "power_to_weight_hard",
        indent: true,
        decimals: 1,
        units: "bhp_t",
      },
      {
        name: "power_to_weight_medium",
        indent: true,
        decimals: 1,
        units: "bhp_t",
      },
      {
        name: "power_to_weight_soft",
        indent: true,
        decimals: 1,
        units: "bhp_t",
      },

      { label: "hull_traverse_speed_on_terrain" },
      {
        name: "hull_traverse_speed_hard",
        indent: true,
        units: "deg_s",
      },
      {
        name: "hull_traverse_speed_medium",
        indent: true,
        units: "deg_s",
      },
      {
        name: "hull_traverse_speed_soft",
        indent: true,
        units: "deg_s",
      },

      { label: "terrain_coefficients" },
      {
        name: "terrain_coefficient_hard",
        indent: true,
        decimals: 0,
      },
      {
        name: "terrain_coefficient_medium",
        indent: true,
        decimals: 0,
      },
      {
        name: "terrain_coefficient_soft",
        indent: true,
        decimals: 0,
      },

      { label: "terrain_coefficients_raw" },
      {
        name: "terrain_coefficient_raw_hard",
        indent: true,
        ranking: CharacteristicRanking.LowerIsBetter,
        decimals: 2,
      },
      {
        name: "terrain_coefficient_raw_medium",
        indent: true,
        ranking: CharacteristicRanking.LowerIsBetter,
        decimals: 2,
      },
      {
        name: "terrain_coefficient_raw_soft",
        indent: true,
        ranking: CharacteristicRanking.LowerIsBetter,
        decimals: 2,
      },

      // TODO: investigate ATTRIBUTE_NAME_TERRAIN_SIDE_FRICTION
      // TODO: investigate ATTRIBUTE_NAME_TERRAIN_FORWARD_FRICTION
    ],
  },

  {
    name: "survivability",
    // render: CharacteristicsGroupRender.Statistical,
    order: [
      { name: "health", units: "hp" },
      { name: "armor_bonus", decimals: 1, units: "percentage" },
      {
        name: "fire_chance",
        ranking: CharacteristicRanking.LowerIsBetter,
        decimals: 0,
        units: "percentage",
      },
      { name: "ramming_resistance", decimals: 0, units: "percentage" },
      { name: "crew_count" },

      { label: "protection" },
      {
        name: "protection_crew",
        indent: true,
        decimals: 0,
        units: "percentage",
      },
      {
        name: "protection_engine",
        indent: true,
        decimals: 0,
        units: "percentage",
      },
      {
        name: "protection_ammo_rack",
        indent: true,
        decimals: 0,
        units: "percentage",
      },

      { label: "damage_reduction" },
      {
        name: "damage_reduction_non_he",
        indent: true,
        decimals: 0,
        units: "percentage",
      },
      {
        name: "damage_reduction_he",
        indent: true,
        decimals: 0,
        units: "percentage",
      },
      {
        name: "damage_reduction_he_large",
        indent: true,
        decimals: 0,
        units: "percentage",
      },

      { label: "penetration_reduction" },
      {
        name: "penetration_reduction_he_large",
        indent: true,
        decimals: 0,
        units: "percentage",
      },

      // { name: "fire_rate", units: "hp_s" },

      // { toy: "fire_health_burn" },

      // TODO: investigate ATTRIBUTE_NAME_MAX_FIRE_DURATION
    ],
  },

  {
    name: "modules",
    order: [
      { label: "module_health" },
      { name: "module_health_gun", indent: true, decimals: 0, units: "hp" },
      {
        name: "module_health_ammo_rack",
        indent: true,
        decimals: 0,
        units: "hp",
      },
      { name: "module_health_track", indent: true, decimals: 0, units: "hp" },
      {
        name: "module_health_fuel_tank",
        indent: true,
        decimals: 0,
        units: "hp",
      },
      { name: "module_health_engine", indent: true, decimals: 0, units: "hp" },
      {
        name: "module_health_turret_rotator",
        indent: true,
        decimals: 0,
        units: "hp",
      },
      {
        name: "module_health_observation_device",
        indent: true,
        decimals: 0,
        units: "hp",
      },

      { label: "module_repair_time" },
      {
        name: "module_repair_time_gun",
        indent: true,
        ranking: CharacteristicRanking.LowerIsBetter,
        decimals: 1,
        units: "s",
      },
      {
        name: "module_repair_time_track",
        indent: true,
        ranking: CharacteristicRanking.LowerIsBetter,
        decimals: 1,
        units: "s",
      },
      {
        name: "module_repair_time_engine",
        indent: true,
        ranking: CharacteristicRanking.LowerIsBetter,
        decimals: 1,
        units: "s",
      },
      {
        name: "module_repair_time_turret_rotator",
        indent: true,
        ranking: CharacteristicRanking.LowerIsBetter,
        decimals: 1,
        units: "s",
      },
      {
        name: "module_repair_time_observation_device",
        indent: true,
        ranking: CharacteristicRanking.LowerIsBetter,
        decimals: 1,
        units: "s",
      },

      { label: "module_repair_speed" },
      {
        name: "module_repair_speed_gun",
        indent: true,
        decimals: 1,
        units: "hp_s",
      },
      {
        name: "module_repair_speed_ammo_rack",
        indent: true,
        decimals: 1,
        units: "hp_s",
      },
      {
        name: "module_repair_speed_track",
        indent: true,
        decimals: 1,
        units: "hp_s",
      },
      {
        name: "module_repair_speed_fuel_tank",
        indent: true,
        decimals: 1,
        units: "hp_s",
      },
      {
        name: "module_repair_speed_engine",
        indent: true,
        decimals: 1,
        units: "hp_s",
      },
      {
        name: "module_repair_speed_turret_rotator",
        indent: true,
        decimals: 1,
        units: "hp_s",
      },
      {
        name: "module_repair_speed_observation_device",
        indent: true,
        decimals: 1,
        units: "hp_s",
      },

      { label: "module_repaired_health" },
      {
        name: "module_repaired_health_gun",
        indent: true,
        decimals: 0,
        units: "hp",
      },
      {
        name: "module_repaired_health_ammo_rack",
        indent: true,
        decimals: 0,
        units: "hp",
      },
      {
        name: "module_repaired_health_track",
        indent: true,
        decimals: 0,
        units: "hp",
      },
      {
        name: "module_repaired_health_fuel_tank",
        indent: true,
        decimals: 0,
        units: "hp",
      },
      {
        name: "module_repaired_health_engine",
        indent: true,
        decimals: 0,
        units: "hp",
      },
      {
        name: "module_repaired_health_turret_rotator",
        indent: true,
        decimals: 0,
        units: "hp",
      },
      {
        name: "module_repaired_health_observation_device",
        indent: true,
        decimals: 0,
        units: "hp",
      },
    ],
  },

  // The same for every tank, as only equipment changes these
  {
    name: "consumables",
    sortable: false,
    order: [
      { name: "consumables_duration", decimals: 0, units: "percentage" },
      {
        name: "consumables_cooldown",
        ranking: CharacteristicRanking.LowerIsBetter,
        decimals: 0,
        units: "percentage",
      },
    ],
  },

  {
    name: "stealth",
    // render: CharacteristicsGroupRender.Statistical,
    order: [
      { name: "view_range", units: "m" },

      { label: "camouflage" },
      {
        name: "camouflage_still",
        indent: true,
        decimals: 2,
        units: "percentage",
      },
      {
        name: "camouflage_moving",
        indent: true,
        decimals: 2,
        units: "percentage",
      },
      {
        name: "camouflage_shooting_still",
        indent: true,
        decimals: 2,
        units: "percentage",
      },
      {
        name: "camouflage_shooting_moving",
        indent: true,
        decimals: 2,
        units: "percentage",
      },
      {
        name: "camouflage_on_fire",
        indent: true,
        decimals: 2,
        units: "percentage",
      },

      { toy: "view_range" },

      {
        name: "width",
        ranking: CharacteristicRanking.LowerIsBetter,
        decimals: 1,
        units: "m",
      },
      {
        name: "height",
        ranking: CharacteristicRanking.LowerIsBetter,
        decimals: 1,
        units: "m",
      },
      {
        name: "length",
        ranking: CharacteristicRanking.LowerIsBetter,
        decimals: 1,
        units: "m",
      },
    ],
  },
];

export const CHARACTERISTIC_RENDER_CONFIGS = new Map<
  CharacteristicName,
  CharacteristicRenderConfig
>();

for (const group of CHARACTERISTICS_GROUPS) {
  for (const config of group.order) {
    if (!("name" in config)) continue;
    CHARACTERISTIC_RENDER_CONFIGS.set(config.name, config);
  }
}
