import { I_HAT, J_HAT, K_HAT } from "@blitzkit/core";
import { invalidate } from "@react-three/fiber";
import { EventDispatcher, Vector3, type PerspectiveCamera } from "three";
import { clamp, degToRad } from "three/src/math/MathUtils.js";
import {
  CAMERA_DRAG_DOLLY_DISTANCE,
  CAMERA_GROUND_CLEARANCE,
  CAMERA_GROUND_ITERATIONS,
  CAMERA_PHI_EPSILON,
  CAMERA_WHEEL_DOLLY_DISTANCE,
} from "../../config/camera";
import type { GroundSampler } from "../../types/groundSampler";
import type { Orbit } from "../../types/orbit";
import { controlsEnabledEvent } from "../controlsEnabled";
import { dampOrbit } from "./dampOrbit";
import { placeOrbitCamera } from "./placeOrbitCamera";
import { PointerTracker } from "./pointerTracker";

const MAX_PHI = Math.PI - CAMERA_PHI_EPSILON;

enum Gesture {
  Rotate,
  Pan,
  Dolly,
}

interface OrbitRigOptions {
  rotatable: boolean;
  zoomable: boolean;
}

const workingVector3 = new Vector3();

function copyOrbit(target: Orbit, source: Orbit) {
  target.angles = { ...source.angles };
  target.r = source.r;
  target.center.copy(source.center);
}

function clampPhi(phi: number) {
  return clamp(phi, CAMERA_PHI_EPSILON, MAX_PHI);
}

// The camera controls shared by every canvas: `displayed` is what the camera
// shows, and it eases toward `orbit`
export class OrbitRig extends EventDispatcher {
  readonly orbit: Orbit;
  readonly displayed: Orbit;

  // When set, the center stays on it, panning only moves the center horizontally
  // and the camera stays above it
  ground: GroundSampler | null = null;

  constructor(
    private readonly camera: PerspectiveCamera,
    public home: Orbit,
    public minR: number,
    public maxR: number,
  ) {
    super();

    this.orbit = { ...home, center: new Vector3() };
    this.displayed = { ...home, center: new Vector3() };

    this.reset();
    this.snap();
  }

  connect(element: HTMLElement, { rotatable, zoomable }: OrbitRigOptions) {
    let gesture = Gesture.Rotate;

    const rotate = (dx: number, dy: number) => {
      if (!rotatable) return;

      this.orbit.angles.theta -= (dx / window.innerWidth) * Math.PI;
      this.orbit.angles.phi = clampPhi(
        this.orbit.angles.phi - (dy / window.innerHeight) * Math.PI,
      );
      this.liftAboveGround(this.orbit);
    };

    const dolly = (scale: number) => {
      if (zoomable) this.dolly(scale);
    };

    const tracker = new PointerTracker(element, {
      accepts(event) {
        return event.pointerType !== "mouse" || event.button <= 2;
      },

      start(event) {
        gesture = Gesture.Rotate;

        if (event.pointerType !== "mouse") return;

        switch (event.button) {
          case 0: {
            if (event.shiftKey || event.ctrlKey || event.metaKey) {
              gesture = Gesture.Pan;
            }

            break;
          }

          case 1: {
            gesture = Gesture.Dolly;
            break;
          }

          case 2: {
            gesture = Gesture.Pan;
            break;
          }
        }
      },

      move: (event, previous) => {
        if (!controlsEnabledEvent.last) return;

        const dx = event.clientX - previous.clientX;
        const dy = event.clientY - previous.clientY;

        if (tracker.pointers.length === 1) {
          switch (gesture) {
            case Gesture.Rotate: {
              rotate(dx, dy);
              break;
            }

            case Gesture.Pan: {
              this.pan(dx, dy, element);
              break;
            }

            case Gesture.Dolly: {
              dolly(2 ** (dy / CAMERA_DRAG_DOLLY_DISTANCE));
              break;
            }
          }

          this.place();

          return;
        }

        const pinch = tracker.pinch(event, previous);

        if (pinch === null) return;

        dolly(1 / pinch.scale);

        if (rotatable) this.twist(pinch.angle);

        this.pan(dx / 2, dy / 2, element);
        this.place();
      },
    });

    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();

      if (!controlsEnabledEvent.last) return;

      dolly(2 ** (event.deltaY / CAMERA_WHEEL_DOLLY_DISTANCE));
      this.place();
    };

    function handleScroll(event: Event) {
      event.preventDefault();
    }

    const disconnect = tracker.connect();

    element.addEventListener("wheel", handleWheel);
    document.body.addEventListener("scroll", handleScroll);

    return () => {
      disconnect();
      element.removeEventListener("wheel", handleWheel);
      document.body.removeEventListener("scroll", handleScroll);
    };
  }

  reset() {
    copyOrbit(this.orbit, this.home);
    invalidate();
  }

  // Skips the easing
  snap() {
    copyOrbit(this.displayed, this.orbit);
    this.place();
  }

  turnTo(phi: number, theta: number) {
    this.orbit.angles.phi = clampPhi(phi);
    this.orbit.angles.theta = theta;
    this.liftAboveGround(this.orbit);

    invalidate();
  }

  aim(position: Vector3, target: Vector3) {
    workingVector3.copy(position).sub(target);

    this.orbit.r = workingVector3.length();
    this.orbit.angles.phi = Math.acos(workingVector3.y / this.orbit.r);
    this.orbit.angles.theta = Math.atan2(workingVector3.x, workingVector3.z);
    this.orbit.center.copy(target);

    invalidate();
  }

  update(delta: number) {
    if (dampOrbit(this.displayed, this.orbit, delta)) this.place();
  }

  // Tilts the orbit up until the camera clears the ground. Tilting also moves
  // the camera over different ground, hence the iterations
  private liftAboveGround(orbit: Orbit) {
    if (this.ground === null) return;

    const sinTheta = Math.sin(orbit.angles.theta);
    const cosTheta = Math.cos(orbit.angles.theta);

    for (let index = 0; index < CAMERA_GROUND_ITERATIONS; index++) {
      const reach = orbit.r * Math.sin(orbit.angles.phi);
      const ground = this.ground(
        orbit.center.x + reach * sinTheta,
        orbit.center.z + reach * cosTheta,
      );
      const minHeight = ground + CAMERA_GROUND_CLEARANCE - orbit.center.y;
      const maxPhi = clampPhi(Math.acos(clamp(minHeight / orbit.r, -1, 1)));

      if (orbit.angles.phi <= maxPhi) return;

      orbit.angles.phi = maxPhi;
    }
  }

  private place() {
    this.liftAboveGround(this.displayed);
    placeOrbitCamera(
      this.camera,
      this.displayed.center,
      this.displayed.r,
      this.displayed.angles.phi,
      this.displayed.angles.theta,
    );

    invalidate();
  }

  // Panning, zooming and twisting apply to both orbits so they stay
  // immediate, even while a pose is still easing in
  private pan(dx: number, dy: number, element: HTMLElement) {
    const halfFov = degToRad(this.camera.getEffectiveFOV()) / 2;
    const scale =
      (2 * this.displayed.r * Math.tan(halfFov)) / element.clientHeight;

    workingVector3
      .copy(I_HAT)
      .applyQuaternion(this.camera.quaternion)
      .multiplyScalar(-dx * scale);
    this.orbit.center.add(workingVector3);
    this.displayed.center.add(workingVector3);

    if (this.ground === null) {
      workingVector3.copy(J_HAT).applyQuaternion(this.camera.quaternion);
    } else {
      workingVector3
        .copy(K_HAT)
        .negate()
        .applyAxisAngle(J_HAT, this.displayed.angles.theta);
    }

    workingVector3.multiplyScalar(dy * scale);
    this.orbit.center.add(workingVector3);
    this.displayed.center.add(workingVector3);

    if (this.ground === null) return;

    // Only the target, so the camera eases over bumps
    this.orbit.center.y = this.ground(this.orbit.center.x, this.orbit.center.z);
  }

  private twist(angle: number) {
    this.orbit.angles.theta += angle;
    this.displayed.angles.theta += angle;
    this.liftAboveGround(this.orbit);
  }

  private dolly(scale: number) {
    // poses can place the camera closer than minR; zooming must not snap it out
    const minR = Math.min(this.minR, this.orbit.r);
    const r = Math.min(this.maxR, Math.max(minR, this.orbit.r * scale));

    this.displayed.r *= r / this.orbit.r;
    this.orbit.r = r;
  }
}
