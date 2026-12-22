import {
  CharacteristicRanking,
  type CharacteristicName,
  type CharacteristicRenderConfig,
  type RenderedCharacteristicName,
} from "../types/characteristics";
import { CHARACTERISTIC_RENDER_CONFIGS } from "./characteristicsGroups";

// Changes too small for a characteristic's own precision get up to this many
export const EFFECT_MAX_DECIMALS = 3;

// What the client lists among the changed parameters of a tank, in its order
export const EFFECT_CHARACTERISTICS: RenderedCharacteristicName[] = [
  "health",
  "armor",
  "module_health",
  "fire_chance",
  "track_repair_time",
  "view_range",
  "camouflage_still",
  "camouflage_moving",
  "camouflage_shooting_still",

  "dpm",
  "reload",
  "reloads",
  "clip_size",
  "intra_clip",
  "damage",
  "penetration",
  "penetration_at_500m",
  "shell_velocity",
  "aim_time",
  "dispersion",
  "dispersion_moving",
  "dispersion_hull_traversing",
  "dispersion_turret_traversing",
  "dispersion_after_shooting",
  "gun_elevation",
  "gun_depression",

  "speed_top",
  "speed_reverse",
  "engine_power",
  "weight",
  "power_to_weight",
  "hull_traverse_speed",
  "turret_traverse_speed",
  "terrain_coefficient_hard",
  "terrain_coefficient_medium",
  "terrain_coefficient_soft",

  "steady_aim_system_duration",
  "steady_aim_system_aiming_speed",
  "steady_aim_system_dispersion",
  "steady_aim_system_activation_condition",

  "burst_mode_interval",
  "burst_mode_penetrations",
  "burst_mode_target_order",

  "combat_frenzy_reload_bonus",
  "combat_frenzy_max_stacks",
  "combat_frenzy_keep_stacks",

  "external_ammo_module_reload_change",
  "external_ammo_module_activation_condition",

  "ramming_configuration_damage_bonus",
  "ramming_configuration_track_damage_bonus",
  "ramming_configuration_damage_reduction",

  "nitro_engine_power",
  "nitro_top_speed",
  "nitro_rotation_speed",
  "nitro_duration",
  "nitro_cooling_duration",

  "shell_overheat_boost",
  "shell_overheat_charge_time",
  "shell_overheat_activation_delay",
  "shell_overheat_max_speed",

  "auxiliary_weapons_damage",
  "auxiliary_weapons_interval",
  "auxiliary_weapons_cooldown",

  "unguided_rocket_damage",
  "unguided_rocket_initial_speed",
  "unguided_rocket_acceleration",
  "unguided_rocket_intra_clip",
  "unguided_rocket_container_reload",
];

// Everything the characteristics panel shows, and what only makes sense as a
// change
export const EFFECT_RENDER_CONFIGS = new Map<
  CharacteristicName,
  CharacteristicRenderConfig
>([
  ...CHARACTERISTIC_RENDER_CONFIGS,

  ["armor", { name: "armor", decimals: 0, units: "percentage" }],
  [
    "module_health",
    { name: "module_health", decimals: 0, units: "percentage" },
  ],
  [
    "external_ammo_module_reload_change",
    {
      name: "external_ammo_module_reload_change",
      ranking: CharacteristicRanking.LowerIsBetter,
      decimals: 1,
      units: "s",
    },
  ],
]);

// Changes of something unknown, so there is no value to show beside them
export const EFFECT_VALUELESS = new Set<CharacteristicName>([
  "external_ammo_module_reload_change",
]);
