import { Session } from "../stores/session";

// Deferred so hydration matches the server, which has no stored session
export function useSessionStarted() {
  return Session.useDeferred((state) => state.player !== undefined, false);
}
