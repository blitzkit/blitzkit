// Pixels per unit of motion below which a drag stops speeding up, so points
// that barely move on screen don't fling what they're on
export const DRAG_DAMPING = 32;

// Fraction of its full size on screen that foreshortened motion counts as at least
export const DRAG_MIN_FORESHORTENING = 0.5;

// How open the grabbed point's circle around the turret has to look, from 0 for
// edge-on to 1 for top-down, for the point to be led around it by the pointer.
// Flatter circles spin on instead, since the point would get stuck at their ends
export const AIM_FOLLOW_OPENNESS = 0.5;

// Same as DRAG_DAMPING for the gun's pitch, as a fraction of the yaw circle's
// size. Keeps it still when looking down on the gun
export const AIM_PITCH_DAMPING = 0.3;

// Radians between the poses motion is measured across
export const AIM_STEP = 0.01;
