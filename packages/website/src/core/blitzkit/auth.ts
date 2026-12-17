import { App } from "../../stores/app";

export enum AuthProvider {
  Wargaming = "wargaming",
}

export const authProviderNames = new Map([
  [AuthProvider.Wargaming, "Wargaming"],
]);

// Only same-origin paths, so a crafted link can't redirect off-site or run a javascript: URL
function returnHref(searchParams: URLSearchParams) {
  const value = searchParams.get("return");

  if (value === null || !URL.canParse(value, location.origin)) return "/";

  const url = new URL(value, location.origin);

  if (url.origin !== location.origin) return "/";

  return url.href;
}

export function authorize(provider: AuthProvider) {
  const searchParams = new URLSearchParams(location.search);

  switch (provider) {
    case AuthProvider.Wargaming: {
      const params = [
        "expires_at",
        "access_token",
        "account_id",
        "nickname",
      ].map((key) => searchParams.get(key));

      // Missing when the user cancels on Wargaming's side
      if (!params.every((value) => value !== null)) break;

      const [expiresAt, token, id, nickname] = params;

      App.mutate((draft) => {
        draft.logins.wargaming = {
          expires: Number(expiresAt) * 1000,
          token,
          id: Number(id),
          nickname,
        };
      });

      break;
    }

    default: {
      throw new Error(`Unknown provider: ${provider}`);
    }
  }

  location.href = returnHref(searchParams);
}

export function signOut(provider: AuthProvider) {
  switch (provider) {
    case AuthProvider.Wargaming: {
      App.mutate((draft) => {
        draft.logins.wargaming = undefined;
      });

      break;
    }

    default: {
      throw new Error(`Unknown provider: ${provider}`);
    }
  }
}
