import { useTexture } from "@react-three/drei";
import {
  MODULES_SIGN_DECAL_GAP,
  MODULES_SIGN_DOG_IMAGE,
  MODULES_SIGN_DOG_SIZE,
  MODULES_SIGN_PLANK_DEPTH,
} from "../../config/modulesSign";

const DOG_Z = -MODULES_SIGN_PLANK_DEPTH / 2 - MODULES_SIGN_DECAL_GAP;

export function TankopediaModulesSignDog() {
  const texture = useTexture(MODULES_SIGN_DOG_IMAGE);

  return (
    <mesh position-z={DOG_Z} rotation-y={Math.PI} receiveShadow>
      <planeGeometry args={[MODULES_SIGN_DOG_SIZE, MODULES_SIGN_DOG_SIZE]} />
      <meshStandardMaterial map={texture} />
    </mesh>
  );
}
