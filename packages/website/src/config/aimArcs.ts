import { mauveDark } from "@radix-ui/colors";

// Meters from the gun's pivot
export const AIM_ARC_RADIUS = 2.5;

// Radians between the points along an arc
export const AIM_ARC_RESOLUTION = 0.03;

// Radians below which there's no angle worth showing
export const AIM_ARC_MIN = 0.002;

export const AIM_ARC_COLOR = mauveDark.mauve11;
// Pixels
export const AIM_ARC_LINE_WIDTH = 2;

// Milliseconds the arcs stay after the aim last changed
export const AIM_ARC_LINGER = 1200;
export const AIM_ARC_FADE_DAMPING = 12;
// Opacity this close to its target counts as there
export const AIM_ARC_FADE_EPSILON = 0.01;
