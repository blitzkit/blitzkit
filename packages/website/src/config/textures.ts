// The slowest machines that build the site have this many cores
export const TEXTURE_ENCODER_WORKERS = 4;
// Of UASTC's levels, 0 to 4. Beyond this one the error barely shrinks while the
// time doubles.
export const TEXTURE_ENCODER_LEVEL = 1;
export const TEXTURE_ENCODER_CACHE = "../../temp/textures";
