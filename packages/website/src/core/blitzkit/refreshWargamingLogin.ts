import { idToRegion, RETRY_ERRORS, type BlitzResponse } from "@blitzkit/core";
import { assertSecret } from "@blitzkit/vfs/src/assertSecret";
import { App } from "../../stores/app";

// Tokens last 14 days; prolonging in the last 7 keeps regular visitors signed in
const PROLONG_WINDOW = 7 * 24 * 60 * 60 * 1000;

interface ProlongateData {
  access_token: string;
  account_id: number;
  expires_at: number;
}

function dropToken(id: number) {
  App.mutate((draft) => {
    // Signed out or switched accounts while the request was in flight
    if (draft.logins.wargaming?.id !== id) return;

    draft.logins.wargaming.token = null;
  });
}

export async function refreshWargamingLogin() {
  const login = App.state.logins.wargaming;

  if (login === undefined || login.token === null) return;

  const expiresIn = login.expires - Date.now();

  if (expiresIn > PROLONG_WINDOW) return;

  if (expiresIn <= 0) {
    dropToken(login.id);
    return;
  }

  const region = idToRegion(login.id);
  const applicationId = assertSecret(
    import.meta.env.PUBLIC_WARGAMING_APPLICATION_ID,
  );
  let json: BlitzResponse<ProlongateData>;

  try {
    const response = await fetch(
      `https://api.worldoftanks.${region}/wot/auth/prolongate/?application_id=${applicationId}&access_token=${login.token}`,
    );

    json = await response.json();
  } catch (error) {
    // Offline or a non-JSON error page; the token is still valid, so retry on a later visit
    console.warn("Failed to prolong Wargaming login", error);
    return;
  }

  switch (json.status) {
    case "error": {
      // Only a rejected token is gone; rate limits and outages are retried on a later visit
      if (json.error.message === "INVALID_ACCESS_TOKEN") {
        dropToken(login.id);
        break;
      }

      if (RETRY_ERRORS.includes(json.error.message)) break;

      throw new Error(`Failed to prolong Wargaming login`, {
        cause: json.error.message,
      });
    }

    case "ok": {
      App.mutate((draft) => {
        if (draft.logins.wargaming?.id !== login.id) return;

        draft.logins.wargaming.token = json.data.access_token;
        draft.logins.wargaming.expires = json.data.expires_at * 1000;
      });
      break;
    }
  }
}
