import { AugmentAttributeName } from "@blitzkit/protos";
import type { RenderedCharacteristicName } from "../types/characteristics";

// Degrees between the alternatives of the final group, and what each one spans
export const AUGMENT_ALTERNATIVE_ANGLE = 60;

// Degrees the middle of the alternatives is turned by, to point straight down
export const AUGMENT_ALTERNATIVES_TURN = 90;

// Degrees that turn the square of a notable augment into a diamond
export const AUGMENT_NOTABLE_TILT = 45;

// Changes too small for a characteristic's own precision get up to this many
export const AUGMENT_EFFECT_MAX_DECIMALS = 3;

// Attributes of a shell, by the position of the shell in the gun's list
export const AUGMENT_SHELL_DAMAGE = [
  AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_SHELL_DAMAGE_SLOT_1,
  AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_SHELL_DAMAGE_SLOT_2,
  AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_SHELL_DAMAGE_SLOT_3,
];
export const AUGMENT_SHELL_SPEED = [
  AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_SHELL_SPEED_SLOT_1,
  AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_SHELL_SPEED_SLOT_2,
  AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_SHELL_SPEED_SLOT_3,
];
export const AUGMENT_SHELL_PIERCING_POWER_100 = [
  AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_SHELL_PIERCING_POWER_100_SLOT_1,
  AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_SHELL_PIERCING_POWER_100_SLOT_2,
  AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_SHELL_PIERCING_POWER_100_SLOT_3,
];
export const AUGMENT_SHELL_PIERCING_POWER_500 = [
  AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_SHELL_PIERCING_POWER_500_SLOT_1,
  AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_SHELL_PIERCING_POWER_500_SLOT_2,
  AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_SHELL_PIERCING_POWER_500_SLOT_3,
];

export const AUGMENT_SHELL_ATTRIBUTES = [
  AUGMENT_SHELL_DAMAGE,
  AUGMENT_SHELL_SPEED,
  AUGMENT_SHELL_PIERCING_POWER_100,
  AUGMENT_SHELL_PIERCING_POWER_500,
];

export const AUGMENT_CHARACTERISTICS = new Map<
  AugmentAttributeName,
  RenderedCharacteristicName
>([
  [AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_GUN_RELOAD_TIME, "reload"],

  [AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_SHELL_DAMAGE_SLOT_1, "damage"],
  [AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_SHELL_DAMAGE_SLOT_2, "damage"],
  [AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_SHELL_DAMAGE_SLOT_3, "damage"],
  [
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_SHELL_SPEED_SLOT_1,
    "shell_velocity",
  ],
  [
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_SHELL_SPEED_SLOT_2,
    "shell_velocity",
  ],
  [
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_SHELL_SPEED_SLOT_3,
    "shell_velocity",
  ],
  [
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_SHELL_PIERCING_POWER_100_SLOT_1,
    "penetration",
  ],
  [
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_SHELL_PIERCING_POWER_100_SLOT_2,
    "penetration",
  ],
  [
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_SHELL_PIERCING_POWER_100_SLOT_3,
    "penetration",
  ],
  [
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_SHELL_PIERCING_POWER_500_SLOT_1,
    "penetration_at_500m",
  ],
  [
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_SHELL_PIERCING_POWER_500_SLOT_2,
    "penetration_at_500m",
  ],
  [
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_SHELL_PIERCING_POWER_500_SLOT_3,
    "penetration_at_500m",
  ],

  [
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_DISPERSION_ANGLE_FACTOR_BONUS,
    "dispersion",
  ],
  [
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_DISPERSION_VEHICLE_MOVEMENT_FACTOR,
    "dispersion_moving",
  ],
  [
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_DISPERSION_VEHICLE_ROTATION_FACTOR,
    "dispersion_hull_traversing",
  ],
  [
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_DISPERSION_TURRET_ROTATION_FACTOR,
    "dispersion_turret_traversing",
  ],

  [
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_PITCH_LIMIT_DOWN,
    "gun_depression",
  ],
  [AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_PITCH_LIMIT_UP, "gun_elevation"],

  [AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_FORWARD_MAX_SPEED, "speed_top"],
  [
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_BACKWARD_MAX_SPEED,
    "speed_reverse",
  ],
  [AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_ENGINE_POWER, "engine_power"],
  [
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_HULL_ROTATION_SPEED_FACTOR_BONUS,
    "hull_traverse_speed",
  ],
  [
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_TURRET_ROTATION_SPEED_FACTOR_BONUS,
    "turret_traverse_speed",
  ],

  [AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_MAX_HEALTH, "health"],
  [
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_FIRE_START_CHANCE,
    "fire_chance",
  ],

  [
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_SAS_DURATION,
    "steady_aim_system_duration",
  ],
  [
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_SAS_AIMING_SPEED,
    "steady_aim_system_aiming_speed",
  ],
  [
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_SAS_GUN_DISPERSION,
    "steady_aim_system_dispersion",
  ],
  [
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_SAS_ALLOW_ACTIVATE_ON_HIT,
    "steady_aim_system_activation_condition",
  ],

  [
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_BURST_MODE_INTERVAL,
    "burst_mode_interval",
  ],
  [
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_BURST_MODE_REQUIRED_PENETRATIONS,
    "burst_mode_penetrations",
  ],
  [
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_BURST_MODE_TARGET_ORDER,
    "burst_mode_target_order",
  ],

  [
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_COMBAT_FRENZY_RELOAD_SPEED_BONUS_PER_STACK,
    "combat_frenzy_reload_bonus",
  ],
  [
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_COMBAT_FRENZY_MAX_STACKS,
    "combat_frenzy_max_stacks",
  ],
  [
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_COMBAT_FRENZY_ALLOW_SWITCH_AFTER_KILL,
    "combat_frenzy_keep_stacks",
  ],

  [
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_EXTERNAL_AMMO_MODULE_ALLOW_NON_DAMAGING_HITS,
    "external_ammo_module_activation_condition",
  ],

  [
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_RAMMING_CONFIGURATION_RAMMING_DAMAGE_BONUS,
    "ramming_configuration_damage_bonus",
  ],
  [
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_RAMMING_CONFIGURATION_RAMMING_TRACK_DAMAGE_BONUS,
    "ramming_configuration_track_damage_bonus",
  ],
  [
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_RAMMING_CONFIGURATION_RAMMING_DAMAGE_REDUCTION,
    "ramming_configuration_damage_reduction",
  ],

  [
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_RECHARGEABLE_NITRO_HEATING_DURATION,
    "nitro_duration",
  ],
  [
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_RECHARGEABLE_NITRO_COOLING_DURATION,
    "nitro_cooling_duration",
  ],
  [
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_RECHARGEABLE_NITRO_FWD_SPEED_LIMIT_FACTOR,
    "nitro_top_speed",
  ],
  [
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_RECHARGEABLE_NITRO_ROTATION_SPEED_FACTOR,
    "nitro_rotation_speed",
  ],

  [
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_SHELL_OVERHEAT_MIN_ALPHA_BOOST,
    "shell_overheat_boost",
  ],
  [
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_SHELL_OVERHEAT_CHARGE_TIME,
    "shell_overheat_charge_time",
  ],
  [
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_SHELL_OVERHEAT_ACTIVATION_DELAY,
    "shell_overheat_activation_delay",
  ],
  [
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_SHELL_OVERHEAT_MAX_TANK_SPEED,
    "shell_overheat_max_speed",
  ],

  [
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_AUXILLIARY_WEAPONS_GUN_DAMAGE,
    "auxiliary_weapons_damage",
  ],
  [
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_AUXILLIARY_WEAPONS_GUN_BURST_INTERVAL,
    "auxiliary_weapons_interval",
  ],
  [
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_AUXILLIARY_WEAPONS_GUN_RELOAD_TIME,
    "auxiliary_weapons_cooldown",
  ],

  [
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_UNGUIDED_ROCKET_DAMAGE,
    "unguided_rocket_damage",
  ],
  [
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_UNGUIDED_ROCKET_INITIAL_SPEED,
    "unguided_rocket_initial_speed",
  ],
  [
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_UNGUIDED_ROCKET_ACCELERATION,
    "unguided_rocket_acceleration",
  ],
  [
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_UNGUIDED_ROCKET_INTERCLIP_RELOAD,
    "unguided_rocket_intra_clip",
  ],
  [
    AugmentAttributeName.AUGMENT_ATTRIBUTE_NAME_UNGUIDED_ROCKET_CONTAINER_RELOAD,
    "unguided_rocket_container_reload",
  ],
]);
