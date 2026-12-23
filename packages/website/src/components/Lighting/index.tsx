import { invalidate, useFrame, useThree } from "@react-three/fiber";
import { clamp } from "lodash-es";
import { Quicklime } from "quicklime";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import { HemisphereLight, SpotLight, type Group } from "three";
import {
  HEMISPHERE_INTENSITY,
  HEMISPHERE_LIGHT,
  SPOT_LIGHT_ANGLE,
  SPOT_LIGHT_SHADOW_FOCUS,
  SPOT_LIGHT_SHADOW_NORMAL_BIAS,
  SPOT_LIGHT_SHADOW_RESOLUTION,
  SPOT_LIGHT_TARGET,
} from "../../config/lighting";
import { SPOT_LIGHTS } from "../../core/three/lightingRig";
import "../../core/three/metalReflections";
import { REFLECTION_SKY } from "../../core/three/reflectionSky";
import { sceneChangeEvent } from "../../core/three/sceneChange";
import { useShadowsOnDemand } from "../../hooks/useShadowsOnDemand";
import { Tankopedia } from "../../stores/tankopedia";
import { TankopediaPersistent } from "../../stores/tankopediaPersistent";
import { TankopediaGraphics } from "../../stores/tankopediaPersistent/constants";
import { TankopediaContactShadows } from "../TankopediaContactShadows";

const REVEAL_ANIMATION_TIME = 3;
export const TRANSITION_ANIMATION_TIME = 0.5;

export const transitionEvent = new Quicklime<number>(0);

interface Props {
  // keeps the lights off; toggling fades them out/in
  hidden?: boolean;
}

export function Lighting({ hidden = false }: Props) {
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
          t0={t0}
          animationTime={animationTime}
          holding={holding}
          wrapper={wrapper}
          stop={() => {
            setAnimate(false);
          }}
        />
      )}

      <primitive attach="environment" object={REFLECTION_SKY} />

      <group ref={wrapper}>
        <hemisphereLight {...HEMISPHERE_LIGHT} intensity={0} />

        {SPOT_LIGHTS.map(({ position, intensity }, index) => (
          <spotLight
            key={index}
            position={position}
            intensity={intensity}
            userData={{ intensity }}
            penumbra={1}
            castShadow={castsShadow(graphics, index)}
            decay={1}
            color="#ffffff"
            angle={0}
            target-position={SPOT_LIGHT_TARGET}
            shadow-mapSize={[
              SPOT_LIGHT_SHADOW_RESOLUTION,
              SPOT_LIGHT_SHADOW_RESOLUTION,
            ]}
            shadow-focus={SPOT_LIGHT_SHADOW_FOCUS}
            shadow-normalBias={SPOT_LIGHT_SHADOW_NORMAL_BIAS}
          />
        ))}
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
}

function Animator({
  stop,
  t0,
  animationTime,
  holding,
  wrapper,
}: AnimatorProps) {
  const requestedDisplay = Tankopedia.use(
    (state) => state.loaders.display.requested,
  );
  const display = Tankopedia.use((state) => state.loaders.display.loaded);
  const scene = useThree((state) => state.scene);

  useEffect(() => {
    invalidate();
  }, [requestedDisplay === display]);

  const apply = useCallback((t: number) => {
    if (!wrapper.current) return;

    for (const child of wrapper.current.children) {
      if (child instanceof SpotLight) {
        child.angle = SPOT_LIGHT_ANGLE * t;
        child.intensity = child.userData.intensity;

        if (child.angle === 0) {
          child.intensity = 0;
        }
      } else if (child instanceof HemisphereLight) {
        child.intensity = HEMISPHERE_INTENSITY * t;
      }
    }

    scene.environmentIntensity = t;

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
