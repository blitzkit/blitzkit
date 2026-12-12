import { blueDark, orangeDark } from "@radix-ui/colors";
import { invalidate, useFrame } from "@react-three/fiber";
import { clamp, times } from "lodash-es";
import { Quicklime } from "quicklime";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import { HemisphereLight, SpotLight, type Group } from "three";
import { degToRad, lerp } from "three/src/math/MathUtils.js";
import { sceneChangeEvent } from "../../core/three/sceneChange";
import { useShadowsOnDemand } from "../../hooks/useShadowsOnDemand";
import { Tankopedia } from "../../stores/tankopedia";
import { TankopediaPersistent } from "../../stores/tankopediaPersistent";
import {
  TankopediaDisplay,
  TankopediaGraphics,
} from "../../stores/tankopediaPersistent/constants";
import { TankopediaContactShadows } from "../TankopediaContactShadows";

const ANGLE = degToRad(15);
const REVEAL_ANIMATION_TIME = 3;
export const TRANSITION_ANIMATION_TIME = 0.5;

const LIGHTS_COUNT = 3;
const THETA_OFFSET = degToRad(180 - 45);

const LIGHT_DISTANCE = 20;
const LIGHT_HEIGHT_0 = 7;
const LIGHT_HEIGHT_1 = 10;

const INTENSITY_0 = 2 ** 6;
const INTENSITY_1 = 2 ** 3;
const HEMISPHERE_INTENSITY = 2 ** 0.7;
const NON_PBR_FACTOR = 2;

const SHADOW_RESOLUTION = 2 ** 9;
const SHADOW_FOCUS = 2 ** 0;

export const transitionEvent = new Quicklime<number>(0);

interface Props {
  hasPbr: boolean;
  // keeps the lights off; toggling fades them out/in
  hidden?: boolean;
}

export function Lighting({ hasPbr, hidden = false }: Props) {
  const wrapper = useRef<Group>(null);

  const graphics = TankopediaPersistent.use((state) => state.graphics);
  const requestedDisplay = Tankopedia.use(
    (state) => state.loaders.display.requested,
  );
  const skinPending = Tankopedia.use(
    (state) =>
      state.loaders.skin.requested !== state.loaders.skin.loaded ||
      state.loaders.attachment.requested !== state.loaders.attachment.loaded,
  );

  const animationTime = useRef(REVEAL_ANIMATION_TIME);
  const t0 = useRef(performance.now() / 1e3 - animationTime.current);
  // starts held at the fully-faded point when hidden so there's no fade-in
  const holding = useRef(hidden);

  const isRevealing = useRef(true);
  const isFirstReveal = useRef(true);

  const [animate, setAnimate] = useState(true);

  useShadowsOnDemand();

  useEffect(() => sceneChangeEvent.dispatch(), [graphics]);

  useEffect(() => {
    Tankopedia.mutate((draft) => {
      draft.showControls = true;
      draft.revealed = true;
      draft.loaders.model.loaded = true;
    });
  }, []);

  useEffect(() => {
    if (isRevealing.current) {
      isRevealing.current = false;
    } else {
      animationTime.current = TRANSITION_ANIMATION_TIME;
      t0.current = performance.now() / 1e3;
    }

    setAnimate(true);
  }, [requestedDisplay]);

  useEffect(() => {
    if (isFirstReveal.current) {
      isFirstReveal.current = false;
      return;
    }

    if (hidden) {
      animationTime.current = TRANSITION_ANIMATION_TIME;
      t0.current = performance.now() / 1e3;
      holding.current = true;
    } else if (holding.current) {
      animationTime.current = REVEAL_ANIMATION_TIME;
      t0.current = performance.now() / 1e3 - animationTime.current;
      holding.current = false;
    } else {
      return;
    }

    setAnimate(true);
    invalidate();
  }, [hidden]);

  useEffect(() => {
    if (!skinPending) return;

    animationTime.current = TRANSITION_ANIMATION_TIME;
    t0.current = performance.now() / 1e3;

    setAnimate(true);
  }, [skinPending]);

  return (
    <>
      <TankopediaContactShadows />

      {animate && (
        <Animator
          hasPbr={hasPbr}
          t0={t0}
          animationTime={animationTime}
          holding={holding}
          wrapper={wrapper}
          stop={() => {
            setAnimate(false);
          }}
        />
      )}

      <group ref={wrapper}>
        <hemisphereLight
          intensity={0}
          color={blueDark.blue12}
          groundColor={orangeDark.orange8}
        />

        {times(LIGHTS_COUNT, (index) => {
          const x = index / (LIGHTS_COUNT - 1);
          const theta = 2 * Math.PI * (index / LIGHTS_COUNT) + THETA_OFFSET;
          const position = [
            -LIGHT_DISTANCE * Math.sin(theta),
            lerp(LIGHT_HEIGHT_0, LIGHT_HEIGHT_1, x),
            LIGHT_DISTANCE * Math.cos(theta),
          ] as const;
          const intensity = lerp(INTENSITY_0, INTENSITY_1, x);
          const castShadow = castsShadow(graphics, index);

          const light = useRef<SpotLight>(null!);

          // useHelper(light, SpotLightHelper);

          return (
            <spotLight
              ref={light}
              key={index}
              position={position}
              intensity={intensity}
              userData={{ intensity }}
              penumbra={1}
              castShadow={castShadow}
              decay={1}
              color="#ffffff"
              angle={0}
              target-position={[0, 1.5, 0]}
              shadow-mapSize={[SHADOW_RESOLUTION, SHADOW_RESOLUTION]}
              shadow-focus={SHADOW_FOCUS}
            />
          );
        })}
      </group>
    </>
  );
}

function castsShadow(graphics: TankopediaGraphics, index: number) {
  switch (graphics) {
    case TankopediaGraphics.Low:
      return false;

    case TankopediaGraphics.Medium:
      return index === 0;

    case TankopediaGraphics.High:
      return true;
  }
}

interface AnimatorProps {
  stop: () => void;

  t0: RefObject<number>;
  animationTime: RefObject<number>;
  holding: RefObject<boolean>;
  wrapper: RefObject<Group | null>;
  hasPbr: boolean;
}

function Animator({
  stop,
  t0,
  animationTime,
  holding,
  wrapper,
  hasPbr,
}: AnimatorProps) {
  const requestedDisplay = Tankopedia.use(
    (state) => state.loaders.display.requested,
  );
  const display = Tankopedia.use((state) => state.loaders.display.loaded);

  const factor =
    !hasPbr && display !== TankopediaDisplay.StaticArmor ? NON_PBR_FACTOR : 1;

  useEffect(() => {
    invalidate();
  }, [requestedDisplay === display]);

  const apply = useCallback((t: number) => {
    if (!wrapper.current) return;

    for (const child of wrapper.current.children) {
      if (child instanceof SpotLight) {
        child.angle = ANGLE * t * factor;
        child.intensity = child.userData.intensity;

        if (child.angle === 0) {
          child.intensity = 0;
        }
      } else if (child instanceof HemisphereLight) {
        child.intensity = HEMISPHERE_INTENSITY * t * factor;
      }
    }

    transitionEvent.dispatch(t);
    // spotlight angles shape their shadows
    sceneChangeEvent.dispatch();
  }, []);

  useFrame(({ invalidate }) => {
    const dt = performance.now() / 1e3 - t0.current;
    const x = clamp(dt / animationTime.current, 0, holding.current ? 1 : 2);

    if (x === 2) {
      apply(1);
      stop();
      return;
    }

    // https://www.desmos.com/calculator/awsbahxjku
    const t = (0.5 * Math.sin(Math.PI * (x + 0.5)) + 0.5) ** 2;

    apply(t);

    if (holding.current && x === 1) return;

    invalidate();

    if (
      x >= 1 &&
      Tankopedia.state.loaders.display.loaded !== requestedDisplay
    ) {
      Tankopedia.mutate((draft) => {
        draft.loaders.display.loaded = requestedDisplay;
      });
    }
  });

  return null;
}
