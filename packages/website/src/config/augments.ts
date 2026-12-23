import { AugmentAttributeName } from "@blitzkit/protos";

// Degrees between the alternatives of the final group, and what each one spans
export const AUGMENT_ALTERNATIVE_ANGLE = 60;

// Degrees the middle of the alternatives is turned by, to point straight down
export const AUGMENT_ALTERNATIVES_TURN = 90;

// Degrees that turn the square of a notable augment into a diamond
export const AUGMENT_NOTABLE_TILT = 45;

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
