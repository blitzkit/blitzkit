import { literals } from "@blitzkit/i18n/src/literals";
import { Text } from "@react-three/drei";
import robotoBold from "@fontsource/roboto/files/roboto-latin-700-normal.woff?url";
import { Suspense } from "react";
import { api } from "../../api/dynamic";
import { INITIAL_CAMERA_THETA } from "../../config/camera";
import {
  MODULES_SIGN_BOARD_HEIGHT,
  MODULES_SIGN_BOARD_WIDTH,
  MODULES_SIGN_DECAL_GAP,
  MODULES_SIGN_NAIL_COLOR,
  MODULES_SIGN_NAIL_RADIUS,
  MODULES_SIGN_PLANK_DEPTH,
  MODULES_SIGN_PLANK_HEIGHT,
  MODULES_SIGN_PLANKS,
  MODULES_SIGN_POST_COLOR,
  MODULES_SIGN_POST_SIZE,
  MODULES_SIGN_POSTS,
  MODULES_SIGN_TEXT,
  MODULES_SIGN_TEXT_COLOR,
  MODULES_SIGN_TILT,
} from "../../config/modulesSign";
import { modulesSignPostShape } from "../../core/three/modulesSignPostShape";
import { useStrings } from "../../hooks/useStrings";
import { useUnwrapper } from "../../hooks/useUnwrapper";
import { TankopediaModulesSignDog } from "../TankopediaModulesSignDog";

const tanks = await api.tanks();

const PLANK_FRONT = MODULES_SIGN_PLANK_DEPTH / 2;
// extrusions grow forward from here to the back of the planks
const POST_Z = -PLANK_FRONT - MODULES_SIGN_POST_SIZE;
const POST_SHAPES = MODULES_SIGN_POSTS.map(modulesSignPostShape);
const POST_EXTRUSION = { depth: MODULES_SIGN_POST_SIZE, bevelEnabled: false };

interface TankopediaModulesSignProps {
  id: number;
}

export function TankopediaModulesSign({ id }: TankopediaModulesSignProps) {
  const strings = useStrings();
  const unwrap = useUnwrapper();

  return (
    <group rotation-y={INITIAL_CAMERA_THETA}>
      {POST_SHAPES.map((shape) => (
        <mesh key={shape.uuid} position-z={POST_Z} castShadow receiveShadow>
          <extrudeGeometry args={[shape, POST_EXTRUSION]} />
          <meshStandardMaterial color={MODULES_SIGN_POST_COLOR} />
        </mesh>
      ))}

      <group rotation-z={MODULES_SIGN_TILT}>
        <group position-y={MODULES_SIGN_BOARD_HEIGHT}>
          {MODULES_SIGN_PLANKS.map(({ x, y, color }) => (
            <group key={y} position={[x, y, 0]}>
              <mesh castShadow receiveShadow>
                <boxGeometry
                  args={[
                    MODULES_SIGN_BOARD_WIDTH,
                    MODULES_SIGN_PLANK_HEIGHT,
                    MODULES_SIGN_PLANK_DEPTH,
                  ]}
                />
                <meshStandardMaterial color={color} />
              </mesh>

              {MODULES_SIGN_POSTS.map((post) => (
                <mesh key={post.x} position={[post.x - x, 0, PLANK_FRONT]}>
                  <sphereGeometry args={[MODULES_SIGN_NAIL_RADIUS]} />
                  <meshStandardMaterial
                    color={MODULES_SIGN_NAIL_COLOR}
                    roughness={0.5}
                  />
                </mesh>
              ))}
            </group>
          ))}

          <Suspense>
            <Text
              {...MODULES_SIGN_TEXT}
              font={robotoBold}
              position-z={PLANK_FRONT + MODULES_SIGN_DECAL_GAP}
            >
              {literals(strings.tanks.modules_unavailable, {
                tank_name: unwrap(tanks.tanks[id].name),
              })}
              <meshStandardMaterial color={MODULES_SIGN_TEXT_COLOR} />
            </Text>
          </Suspense>

          <Suspense>
            <TankopediaModulesSignDog />
          </Suspense>
        </group>
      </group>
    </group>
  );
}
