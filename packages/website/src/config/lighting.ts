import { blueDark, orangeDark } from "@radix-ui/colors";
import type { ContactShadows } from "@react-three/drei";
import type { ThreeElements } from "@react-three/fiber";
import type { ComponentProps } from "react";
import { degToRad } from "three/src/math/MathUtils.js";

export const SPOT_LIGHT_COUNT = 3;
export const SPOT_LIGHT_THETA_OFFSET = degToRad(180 - 45);

export const SPOT_LIGHT_DISTANCE = 20;
export const SPOT_LIGHT_HEIGHT_FIRST = 7;
export const SPOT_LIGHT_HEIGHT_LAST = 10;

export const SPOT_LIGHT_INTENSITY_FIRST = 2 ** 6;
export const SPOT_LIGHT_INTENSITY_LAST = 2 ** 3;

export const SPOT_LIGHT_ANGLE = degToRad(15);
export const SPOT_LIGHT_TARGET = [0, 1.5, 0] as const;
// guns of over half the tanks reach out of the lights' cones
export const SPOT_LIGHT_TANK_FLOOR = 2 ** -1;
export const SPOT_LIGHT_SHADOW_RESOLUTION = 2 ** 9;
export const SPOT_LIGHT_SHADOW_FOCUS = 2 ** 0;
export const SPOT_LIGHT_SHADOW_NORMAL_BIAS = 2 ** -5;

export const HEMISPHERE_INTENSITY = 2 ** 0.7;
export const HEMISPHERE_LIGHT = {
  color: blueDark.blue12,
  groundColor: orangeDark.orange8,
} satisfies ThreeElements["hemisphereLight"];

export const CONTACT_SHADOW = {
  // drei's ContactShadows defaults its scale to 10, which multiplies the size
  scale: 10,
  width: 1.5,
  height: 1.5,
  near: 0,
  far: 1,
  opacity: 2 ** 1,
  blur: 2 ** 1,
  resolution: 2 ** 6,
} satisfies ComponentProps<typeof ContactShadows>;
