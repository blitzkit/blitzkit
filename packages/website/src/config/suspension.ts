// The bend the client's `SuspensionComponent` starts with
export const INITIAL_TRACK_SLACK = 0.5;

// The client bends tracks by movement * dt * speed * 100, so by an amount that
// depends on the frame rate. This is its value at 60 frames per second
export const TRACK_BEND_PER_METER = 100 / 60;

// Meters a wheel has to press into a track to hold it up
export const TRACK_CONTACT_DEPTH = 0.005;

// How much the sizes of a chain and its mesh can differ between directions for the
// tank to count as resized
export const TRACK_RESIZE_TOLERANCE = 0.01;

// Meters per second
export const TRACK_LAYING_SPEED = 1.2;

// Meters within which a track counts as level with the ground
export const TRACK_GROUND_RISE = 0.05;

// Meters around a cut within which a vertex counts as being on it
export const TRACK_SLICE_EPSILON = 1e-4;

// Meters between the places a track mesh's top is measured at
export const TRACK_PROFILE_STEP = 0.02;
// Steps to either side within which gaps between track links are closed
export const TRACK_PROFILE_WINDOW = 8;
