import { invalidate, useFrame } from "@react-three/fiber";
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
  SPOT_LIGHT_SHADOW_RESOLUTION_HIGH,
  SPOT_LIGHT_TARGET,
} from "../../config/lighting";
import { SPOT_LIGHTS } from "../../core/three/lightingRig";
import { sceneChangeEvent } from "../../core/three/sceneChange";
import { useShadowsOnDemand } from "../../hooks/useShadowsOnDemand";
import { Tankopedia } from "../../stores/tankopedia";
import { TankopediaPersistent } from "../../stores/tankopediaPersistent";
import { TankopediaGraphics } from "../../stores/tankopediaPersistent/constants";
import { TankopediaContactShadows } from "../TankopediaContactShadows";

export const TRANSITION_ANIMATION_TIME = 0.5;

export const transitionEvent = new Quicklime<number>(0);

interface Props {
  // keeps the lights off; toggling fades them out/in
  hidden?: boolean;
}

export function Lighting({ hidden = false }: Props) {
  const wrapper = useRef<Group>(null);

  const graphics = TankopediaPersistent.use((state) => state.graphics);
  const shadowResolution =
    graphics === TankopediaGraphics.High
      ? SPOT_LIGHT_SHADOW_RESOLUTION_HIGH
      : SPOT_LIGHT_SHADOW_RESOLUTION;
  const requestedTab = Tankopedia.use((state) => state.loaders.tab.requested);
  const requestedSkin = Tankopedia.use((state) => state.loaders.skin.requested);
  const requestedAttachment = Tankopedia.use(
    (state) => state.loaders.attachment.requested,
  );
  const requestedCamouflage = Tankopedia.use(
    (state) => state.loaders.camouflage.requested,
  );

  const t0 = useRef(performance.now() / 1e3 - TRANSITION_ANIMATION_TIME);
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
      t0.current = performance.now() / 1e3;
    }

    setAnimate(true);
  }, [requestedTab]);

  useEffect(() => {
    if (isFirstReveal.current) {
      isFirstReveal.current = false;
      return;
    }

    if (hidden) {
      const now = performance.now() / 1e3;
      const x = clamp((now - t0.current) / TRANSITION_ANIMATION_TIME, 0, 2);

      // the fade is symmetric around its darkest point, so one that is already
      // fading back in turns around at the same brightness
      if (x > 1) t0.current = now - (2 - x) * TRANSITION_ANIMATION_TIME;

      holding.current = true;
    } else if (holding.current) {
      t0.current = performance.now() / 1e3 - TRANSITION_ANIMATION_TIME;
      holding.current = false;
    } else {
      return;
    }

    setAnimate(true);
    invalidate();
  }, [hidden]);

  useEffect(() => {
    const { skin, attachment, camouflage } = Tankopedia.state.loaders;
    const isPending =
      skin.requested !== skin.loaded ||
      attachment.requested !== attachment.loaded ||
      camouflage.requested !== camouflage.loaded;

    // already dark, or on the way there, until what's loading is in
    if (!isPending || holding.current) return;

    t0.current = performance.now() / 1e3;

    setAnimate(true);
    invalidate();
  }, [requestedSkin, requestedAttachment, requestedCamouflage]);

  return (
    <>
      <TankopediaContactShadows />

      {animate && (
        <Animator
          t0={t0}
          holding={holding}
          wrapper={wrapper}
          stop={() => {
            setAnimate(false);
          }}
        />
      )}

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
            shadow-mapSize={[shadowResolution, shadowResolution]}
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
  holding: RefObject<boolean>;
  wrapper: RefObject<Group | null>;
}

function Animator({ stop, t0, holding, wrapper }: AnimatorProps) {
  const requestedTab = Tankopedia.use((state) => state.loaders.tab.requested);
  const tab = Tankopedia.use((state) => state.loaders.tab.loaded);

  useEffect(() => {
    invalidate();
  }, [requestedTab === tab]);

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

    transitionEvent.dispatch(t);
    // spotlight angles shape their shadows
    sceneChangeEvent.dispatch();
  }, []);

  useFrame(({ invalidate }) => {
    const dt = performance.now() / 1e3 - t0.current;
    const x = clamp(dt / TRANSITION_ANIMATION_TIME, 0, holding.current ? 1 : 2);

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

    if (x >= 1 && Tankopedia.state.loaders.tab.loaded !== requestedTab) {
      Tankopedia.mutate((draft) => {
        draft.loaders.tab.loaded = requestedTab;
      });
    }
  });

  return null;
}
