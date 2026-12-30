// TODO: switch to CloseWatcher when adoption is high

interface BackCloseState {
  backClose?: number;
}

// The open surfaces' closers, topmost last
const closers: (() => void)[] = [];

// How many history entries are there for going back to close surfaces from.
// Reloading, or returning from another page, can land on ones left behind
let depth = 0;
let retreatingFrom: string | null = null;
// Going back while another page loads would cancel it or return from it
let leaving = false;

function readDepth() {
  const state = history.state as BackCloseState | null;

  return state?.backClose ?? 0;
}

// Each surface gets its own entry while the press that opened it is recent.
// Browsers skip entries added without one, so none can be added back later
function sync() {
  if (retreatingFrom !== null || leaving) return;

  while (depth < closers.length) {
    depth++;

    const state = { backClose: depth } satisfies BackCloseState;

    // Going back would otherwise undo any scrolling done since. The mode belongs
    // to the entry being returned to, and the new entry copies it
    history.scrollRestoration = "manual";
    history.pushState(state, "");
    history.scrollRestoration = "auto";
  }

  if (depth > closers.length) {
    retreatingFrom = location.href;
    history.go(closers.length - depth);
  }
}

function handleLeave() {
  leaving = true;
}

function handleReturn() {
  leaving = false;
  sync();
}

function handlePopState() {
  const previousDepth = depth;

  depth = readDepth();

  if (previousDepth > 0) history.scrollRestoration = "auto";

  if (retreatingFrom !== null) {
    // The url may have been replaced while the surface was open
    history.replaceState(history.state, "", retreatingFrom);
    retreatingFrom = null;

    sync();

    return;
  }

  // Closers stay until their surface's exit animation ends, so this can call
  // ones that are already closing
  for (const close of closers.slice(depth).reverse()) close();
}

if (typeof window !== "undefined") {
  depth = readDepth();

  window.addEventListener("popstate", handlePopState);
  window.addEventListener("beforeunload", handleLeave);
  window.addEventListener("pagehide", handleLeave);
  window.addEventListener("pageshow", handleReturn);
  sync();
}

// Makes going back call `close` instead of leaving the page. Returns a function
// that unbinds it
export function bindBackClose(close: () => void) {
  // Still here, so whatever was loading was called off or was a download
  leaving = false;

  closers.push(close);
  sync();

  return () => {
    closers.splice(closers.lastIndexOf(close), 1);
    sync();
  };
}
