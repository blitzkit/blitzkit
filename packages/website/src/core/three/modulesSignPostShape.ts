import { Shape, Vector2 } from "three";
import {
  MODULES_SIGN_BOARD_HEIGHT,
  MODULES_SIGN_POST_SIZE,
  MODULES_SIGN_TILT,
} from "../../config/modulesSign";

const ORIGIN = new Vector2();

interface ModulesSignPost {
  x: number;
  top: number;
  tilt: number;
}

// the outline of a post that leans with the sign, but whose foot is cut flat
// where it meets the floor
export function modulesSignPostShape({ x, top, tilt }: ModulesSignPost) {
  const lean = MODULES_SIGN_TILT + tilt;
  const cos = Math.cos(lean);
  const sin = Math.sin(lean);

  const joint = new Vector2(x, MODULES_SIGN_BOARD_HEIGHT).rotateAround(
    ORIGIN,
    MODULES_SIGN_TILT,
  );
  const footX = joint.x + joint.y * Math.tan(lean);
  const footHalfWidth = MODULES_SIGN_POST_SIZE / 2 / cos;

  const tip = new Vector2(-sin, cos)
    .multiplyScalar(top - MODULES_SIGN_BOARD_HEIGHT)
    .add(joint);
  const side = new Vector2(cos, sin).multiplyScalar(MODULES_SIGN_POST_SIZE / 2);

  return new Shape([
    new Vector2(footX - footHalfWidth, 0),
    new Vector2(footX + footHalfWidth, 0),
    tip.clone().add(side),
    tip.clone().sub(side),
  ]);
}
