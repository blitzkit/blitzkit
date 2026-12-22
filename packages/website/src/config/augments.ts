import type { RenderedCharacteristicName } from "../types/characteristics";

// Degrees between the alternatives of the final group, and what each one spans
export const AUGMENT_ALTERNATIVE_ANGLE = 60;

// Where the loadout stops being a sidebar, same as in its stylesheet
export const AUGMENT_TREE_STACKED_QUERY = "(width < 44rem)";

// How much of the tree is there before it opens, counted from the final group
export const AUGMENT_TREE_PEEK_COLUMNS = 2;

// Changes too small for a characteristic's own precision get up to this many
export const AUGMENT_EFFECT_MAX_DECIMALS = 3;

// By the attribute's name without its `ATTRIBUTE_NAME_` prefix and shell slot
export const AUGMENT_CHARACTERISTICS = new Map<
  string,
  RenderedCharacteristicName
>([
  ["GUN_RELOAD_TIME", "reload"],

  ["SHELL_DAMAGE", "damage"],
  ["SHELL_SPEED", "shell_velocity"],
  ["SHELL_PIERCING_POWER_100", "penetration"],
  ["SHELL_PIERCING_POWER_500", "penetration_at_500m"],

  ["DISPERSION_ANGLE_FACTOR_BONUS", "dispersion"],
  ["DISPERSION_VEHICLE_MOVEMENT_FACTOR", "dispersion_moving"],
  ["DISPERSION_VEHICLE_ROTATION_FACTOR", "dispersion_hull_traversing"],
  ["DISPERSION_TURRET_ROTATION_FACTOR", "dispersion_turret_traversing"],

  ["PITCH_LIMIT_DOWN", "gun_depression"],
  ["PITCH_LIMIT_UP", "gun_elevation"],

  ["FORWARD_MAX_SPEED", "speed_top"],
  ["BACKWARD_MAX_SPEED", "speed_reverse"],
  ["ENGINE_POWER", "engine_power"],
  ["HULL_ROTATION_SPEED_FACTOR_BONUS", "hull_traverse_speed"],
  ["TURRET_ROTATION_SPEED_FACTOR_BONUS", "turret_traverse_speed"],

  ["MAX_HEALTH", "health"],
  ["FIRE_START_CHANCE", "fire_chance"],

  ["SAS_DURATION", "steady_aim_system_duration"],
  ["SAS_AIMING_SPEED", "steady_aim_system_aiming_speed"],
  ["SAS_GUN_DISPERSION", "steady_aim_system_dispersion"],
  ["SAS_ALLOW_ACTIVATE_ON_HIT", "steady_aim_system_activation_condition"],

  ["BURST_MODE_INTERVAL", "burst_mode_interval"],
  ["BURST_MODE_REQUIRED_PENETRATIONS", "burst_mode_penetrations"],
  ["BURST_MODE_TARGET_ORDER", "burst_mode_target_order"],

  ["COMBAT_FRENZY_RELOAD_SPEED_BONUS_PER_STACK", "combat_frenzy_reload_bonus"],
  ["COMBAT_FRENZY_MAX_STACKS", "combat_frenzy_max_stacks"],
  ["COMBAT_FRENZY_ALLOW_SWITCH_AFTER_KILL", "combat_frenzy_keep_stacks"],

  [
    "EXTERNAL_AMMO_MODULE_ALLOW_NON_DAMAGING_HITS",
    "external_ammo_module_activation_condition",
  ],

  [
    "RAMMING_CONFIGURATION_RAMMING_DAMAGE_BONUS",
    "ramming_configuration_damage_bonus",
  ],
  [
    "RAMMING_CONFIGURATION_RAMMING_TRACK_DAMAGE_BONUS",
    "ramming_configuration_track_damage_bonus",
  ],
  [
    "RAMMING_CONFIGURATION_RAMMING_DAMAGE_REDUCTION",
    "ramming_configuration_damage_reduction",
  ],

  ["RECHARGEABLE_NITRO_HEATING_DURATION", "nitro_duration"],
  ["RECHARGEABLE_NITRO_COOLING_DURATION", "nitro_cooling_duration"],
  ["RECHARGEABLE_NITRO_FWD_SPEED_LIMIT_FACTOR", "nitro_top_speed"],
  ["RECHARGEABLE_NITRO_ROTATION_SPEED_FACTOR", "nitro_rotation_speed"],

  ["SHELL_OVERHEAT_MIN_ALPHA_BOOST", "shell_overheat_boost"],
  ["SHELL_OVERHEAT_CHARGE_TIME", "shell_overheat_charge_time"],
  ["SHELL_OVERHEAT_ACTIVATION_DELAY", "shell_overheat_activation_delay"],
  ["SHELL_OVERHEAT_MAX_TANK_SPEED", "shell_overheat_max_speed"],

  ["AUXILLIARY_WEAPONS_GUN_DAMAGE", "auxiliary_weapons_damage"],
  ["AUXILLIARY_WEAPONS_GUN_BURST_INTERVAL", "auxiliary_weapons_interval"],
  ["AUXILLIARY_WEAPONS_GUN_RELOAD_TIME", "auxiliary_weapons_cooldown"],

  ["UNGUIDED_ROCKET_DAMAGE", "unguided_rocket_damage"],
  ["UNGUIDED_ROCKET_INITIAL_SPEED", "unguided_rocket_initial_speed"],
  ["UNGUIDED_ROCKET_ACCELERATION", "unguided_rocket_acceleration"],
  ["UNGUIDED_ROCKET_INTERCLIP_RELOAD", "unguided_rocket_intra_clip"],
  ["UNGUIDED_ROCKET_CONTAINER_RELOAD", "unguided_rocket_container_reload"],
]);
