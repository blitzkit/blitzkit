import { brownDark, grayDark } from "@radix-ui/colors";
import { degToRad } from "three/src/math/MathUtils.js";

export const MODULES_SIGN_TILT = degToRad(-5);

// meters, like the tanks
export const MODULES_SIGN_BOARD_WIDTH = 4.2;
export const MODULES_SIGN_BOARD_HEIGHT = 1.8;
export const MODULES_SIGN_PLANK_HEIGHT = 0.56;
export const MODULES_SIGN_PLANK_DEPTH = 0.08;

// top to bottom
export const MODULES_SIGN_PLANKS = [
  { x: 0.06, y: 0.87, color: brownDark.brown9 },
  { x: -0.08, y: 0.29, color: brownDark.brown8 },
  { x: 0.03, y: -0.29, color: brownDark.brown9 },
  { x: -0.04, y: -0.87, color: brownDark.brown8 },
];

export const MODULES_SIGN_POSTS = [
  { x: -1.8, top: 3.15, tilt: degToRad(1.5) },
  { x: 1.8, top: 2.95, tilt: degToRad(-2) },
];
export const MODULES_SIGN_POST_SIZE = 0.16;
export const MODULES_SIGN_POST_COLOR = brownDark.brown7;

export const MODULES_SIGN_NAIL_RADIUS = 0.035;
export const MODULES_SIGN_NAIL_COLOR = grayDark.gray11;

export const MODULES_SIGN_TEXT = {
  fontSize: 0.22,
  lineHeight: 1.35,
  maxWidth: 3.3,
  textAlign: "center",
} as const;
export const MODULES_SIGN_TEXT_COLOR = "black";
// keeps the text and the dog from flickering against the planks
export const MODULES_SIGN_DECAL_GAP = 0.005;

export const MODULES_SIGN_DOG_IMAGE =
  "/assets/images/tankopedia/modules-sign-dog.webp";
export const MODULES_SIGN_DOG_SIZE = 1.6;
