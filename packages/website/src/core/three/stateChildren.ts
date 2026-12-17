import type { Object3D } from "three";
import { nameOf } from "../blitzkit/skinTree";

export type SwitchStates = Record<string, string | null>;

// descends only into the active child of state switches; states override the
// switch's own default
export function stateChildren(states: SwitchStates) {
  return function (object: Object3D) {
    if (object.userData.state === undefined) return object.children;

    const name = nameOf(object);
    const state = name in states ? states[name] : object.userData.state;

    return object.children.filter((child) => nameOf(child) === state);
  };
}
