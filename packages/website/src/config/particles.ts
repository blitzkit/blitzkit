export const BLITZKIT_PARTICLE_EFFECT_EXTENSION = "BLITZKIT_particle_effect";

// How finely the curves over a particle's life are baked for its shader
export const PARTICLE_CURVE_SAMPLES = 2 ** 8;

// How far short of a whole particle still spawns one, for rounding errors
export const PARTICLE_SPAWN_EPSILON = 0.001;

// The longest that particles move for at once, in seconds, and how many times at
// most they do to catch up with the time they were hidden
export const PARTICLE_STEP = 1 / 30;
export const PARTICLE_CATCH_UP_STEPS = 600;

// The game's wind gets stronger the longer its frames are. This is for 60 a second.
export const PARTICLE_WIND_SCALE = 100 / 60;

// The game's table of noise, which wind blows particles off course with
export const PARTICLE_NOISE_SIZE = 57;
export const PARTICLE_NOISE_RANGE = 2;
export const PARTICLE_NOISE_AMPLITUDE = 1.5;
export const PARTICLE_NOISE_OFFSETS = [
  [0, 0],
  [123.4, 129845.6],
  [-9519, 9051],
];
