export const LOCK_PATH = "lock.pb";

// Milliseconds. A run that dies blocks the next one for at most the window
export const LOCK_WINDOW = 5 * 60 * 1000;
export const LOCK_RENEWAL = 60 * 1000;
export const LOCK_POLL = 10 * 1000;
