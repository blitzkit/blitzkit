import { invalidate, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import type { Object3D } from "three";
import { TankStates } from "../core/blitzkit/tankStates";
import { sceneChangeEvent } from "../core/three/sceneChange";
import { Tankopedia } from "../stores/tankopedia";
import { useArmorStates } from "./useArmorStates";
import { useDuelModules } from "./useDuelModules";
import { useModel } from "./useModel";

// frames only render on demand, so the first one after a while would skip
// whole transitions
const MAX_DELTA = 1 / 30;

// runs the protagonist's state entities, switching them with its armor states
export function useTankStates(entities: Object3D[]) {
  const { tank } = useDuelModules("protagonist");
  const { gltf } = useModel(tank.id);
  const enabled = useArmorStates("protagonist");
  const animate = Tankopedia.use((state) => state.animate);
  const states = useMemo(
    () => new TankStates(entities, gltf.animations),
    [entities, gltf],
  );
  const applied = useRef<TankStates>(undefined);

  useEffect(() => () => states.dispose(), [states]);

  useEffect(() => {
    // a tank appears in its states, as do changes while nothing animates
    const immediate = applied.current !== states || !Tankopedia.state.animate;
    const ordered = [...tank.armor_states].sort(
      (a, b) => Number(enabled.has(a.id)) - Number(enabled.has(b.id)),
    );

    applied.current = states;

    // states turn off before others turn on, as the Dynamic Armor System does
    for (const state of ordered) {
      states.setTankStateEnabled(state.id, enabled.has(state.id), immediate);
    }

    invalidate();
    sceneChangeEvent.dispatch();
  }, [states, tank, enabled]);

  useEffect(() => invalidate(), [animate]);

  useFrame((_, delta) => {
    if (!animate || !states.isRunning) return;

    states.update(Math.min(delta, MAX_DELTA));
    invalidate();
    sceneChangeEvent.dispatch();
  });
}
