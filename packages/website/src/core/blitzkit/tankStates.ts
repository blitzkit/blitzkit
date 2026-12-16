import {
  ActionEventType,
  ActionTaskType,
  type ActionComponentAction,
  type Hierarchy,
} from "@blitzkit/core";
import {
  AnimationMixer,
  LoopRepeat,
  Object3D,
  type AnimationAction,
  type AnimationClip,
} from "three";
import { nameOf } from "./skinTree";

const SELF_ENTITY = "*** Self ***";

// TankEntitiesNames::GetTankStateEntityName
export function getTankStateEntityName(stateId: number) {
  return `state_entity_${stateId.toString().padStart(2, "0")}`;
}

const TANK_STATE_ENTITY = /^state_entity_(\d+)$/;

export function tankStateEntityId(name: string) {
  const match = TANK_STATE_ENTITY.exec(name);

  return match === null ? undefined : Number(match[1]);
}

// the tank's state entities, which switch with its armor states
export function tankStateEntities(hierarchies: Hierarchy[]) {
  const entities: Hierarchy[] = [];

  for (const hierarchy of hierarchies) {
    if (tankStateEntityId(hierarchy.name) !== undefined) {
      entities.push(hierarchy);
    } else if (hierarchy["#hierarchy"]) {
      entities.push(...tankStateEntities(hierarchy["#hierarchy"]));
    }
  }

  return entities;
}

interface PendingAction {
  owner: Object3D;
  action: ActionComponentAction;
  delay: number;
  timer: number;
}

function findChild(entity: Object3D, name: string) {
  const stack = [...entity.children].reverse();

  while (stack.length > 0) {
    const object = stack.pop()!;

    if (nameOf(object) === name) return object;

    stack.push(...[...object.children].reverse());
  }
}

/**
 * The state entities of one part of a tank (hull, turret...) as the game runs
 * them: TankUtils::SetTankStateEnabled picks each one's StateSwitcherComponent
 * state, which fires its ActionComponent's StateActivated actions, which play
 * motions and switch states in turn.
 */
export class TankStates {
  private readonly mixer: AnimationMixer;
  private readonly clips: Map<string, AnimationClip>;
  private readonly playing = new Map<Object3D, AnimationAction>();
  private readonly pending = new Map<ActionComponentAction, PendingAction>();

  constructor(
    // the state entities, which this takes over
    readonly entities: Object3D[],
    clips: AnimationClip[],
  ) {
    // every clip is bound to the entity it's on
    const root = new Object3D();

    this.mixer = new AnimationMixer(root);
    this.clips = new Map(clips.map((clip) => [clip.name, clip]));

    for (const entity of entities) {
      entity.traverse((object) => {
        if (object.userData.states !== undefined) {
          this.showState(object, object.userData.activeState);
        }
      });

      // nothing until the tank's states are set, which then all fire
      this.showState(entity, -1);
      entity.userData.activeState = undefined;
    }
  }

  // TankUtils::SetTankStateEnabled
  setTankStateEnabled(stateId: number, enabled: boolean, immediate: boolean) {
    const name = getTankStateEntityName(stateId);

    for (const entity of this.entities) {
      if (nameOf(entity) !== name) continue;

      const states: string[] = entity.userData.states;

      // the game never turns a state off mid-transition, as the consumable
      // outlasts it; the viewer can, so a transition left running would
      // reopen a state that's off
      if (!enabled) this.cancelActions(entity);

      this.setActiveState(
        entity,
        enabled ? (immediate && states.length > 1 ? 1 : 0) : -1,
      );
    }
  }

  // whether anything is waiting on time
  get isRunning() {
    return (
      this.pending.size > 0 ||
      [...this.playing.values()].some((action) => action.isRunning())
    );
  }

  update(delta: number) {
    this.mixer.update(delta);

    for (const pending of this.pending.values()) pending.timer += delta;

    this.runDueActions();
  }

  // StateSwitcherComponent::SetActiveState, which StateSwitcherSystem turns
  // into visibility and a StateActivated event
  private setActiveState(entity: Object3D, state: number) {
    if (entity.userData.activeState === state) return;

    this.showState(entity, state);
    this.triggerEvent(entity, ActionEventType.StateActivated, state);
  }

  private showState(entity: Object3D, state: number) {
    const name = (entity.userData.states as string[])[state];

    entity.userData.activeState = state;

    for (const child of entity.children) {
      child.visible = nameOf(child) === name;
    }
  }

  // ActionComponent::TriggerEvent: actions the event starts are restarted
  // with their delay, others carry on
  private triggerEvent(
    owner: Object3D,
    event: ActionEventType,
    stateActivated?: number,
  ) {
    const actions: ActionComponentAction[] = owner.userData.actions ?? [];

    for (const action of actions) {
      if (
        action["act.event"] !== event ||
        (event === ActionEventType.StateActivated &&
          action["act.stateActivated"] !== stateActivated)
      ) {
        continue;
      }

      const delay =
        action["act.delay"] + Math.random() * action["act.delayVariation"];

      this.pending.set(action, { owner, action, delay, timer: 0 });
    }

    this.runDueActions();
  }

  private cancelActions(owner: Object3D) {
    for (const [action, pending] of this.pending) {
      if (pending.owner === owner) this.pending.delete(action);
    }
  }

  private runDueActions() {
    for (const [action, pending] of this.pending) {
      if (pending.timer < pending.delay) continue;

      this.pending.delete(action);
      this.executeTask(pending.owner, action);
    }
  }

  // ActionComponent::GetTaskTarget
  private taskTarget(owner: Object3D, entityName: string) {
    if (entityName === SELF_ENTITY) return owner;

    let target: Object3D | undefined = owner;

    for (const name of entityName.split("->")) {
      target = findChild(target, name.trim());

      if (target === undefined) return;
    }

    return target;
  }

  // ActionComponent::ExecuteTask
  private executeTask(owner: Object3D, action: ActionComponentAction) {
    const target = this.taskTarget(owner, action["act.entityName"]);

    if (target === undefined) return;

    switch (action["act.type"]) {
      case ActionTaskType.MotionStart: {
        this.motionStart(target, action["act.stopAfterNRepeats"]);

        break;
      }

      case ActionTaskType.MotionStop: {
        this.playing.get(target)?.stop();

        break;
      }

      case ActionTaskType.MotionPause:
      case ActionTaskType.MotionResume: {
        const playing = this.playing.get(target);

        if (playing !== undefined) {
          playing.paused = action["act.type"] === ActionTaskType.MotionPause;
        }

        break;
      }

      case ActionTaskType.MotionSetFrame: {
        const playing = this.playing.get(target);

        if (playing !== undefined) playing.time = action["act.motionFrameTime"];

        break;
      }

      case ActionTaskType.SetSwitch:
      case ActionTaskType.ActivateState: {
        if (target.userData.states !== undefined) {
          this.setActiveState(target, action["act.switchIndex"]);
        }

        break;
      }

      case ActionTaskType.StartParticles:
      case ActionTaskType.StopParticles:
      case ActionTaskType.StartSound:
      case ActionTaskType.StopSound:
      case ActionTaskType.TriggerWave:
      case ActionTaskType.TriggerCustomEvent:
      case ActionTaskType.TriggerUIEvent:
      case ActionTaskType.StartHighlightAnimation:
      case ActionTaskType.StartFadeIn:
      case ActionTaskType.StartFadeOut: {
        // TODO: port particles, sounds, waves, events and material animations
        break;
      }
    }
  }

  // a motion plays its repeats and holds its last frame; none plays forever
  private motionStart(target: Object3D, repeats: number) {
    const clip = this.clips.get(target.userData.motion);

    if (clip === undefined) return;

    const action = this.mixer.clipAction(clip, target);

    action.reset();
    action.setLoop(LoopRepeat, repeats > 0 ? repeats : Infinity);
    action.clampWhenFinished = true;
    action.play();
    this.playing.set(target, action);
  }

  dispose() {
    this.mixer.stopAllAction();
  }
}
