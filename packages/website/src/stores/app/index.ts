import { Soapstone } from "soapstone";
import { APP_PERSISTENCE } from "./constants";

export interface WargamingLogin {
  // Null once it expires or can't be prolonged: still signed in by id, which
  // most of the API needs, but a fresh sign-in is asked for when a token is
  token: string | null;
  id: number;
  expires: number;
  // Stored at sign-in so the first paint can greet by name, revalidated in the
  // background for renames. Missing on logins saved before sign-in stored it
  nickname?: string;
}

export enum ReduceMotion {
  Device,
  On,
  Off,
}

export interface App {
  developerInfo: boolean;
  autoLoadModels: boolean;
  reduceMotion: ReduceMotion;
  policiesAgreementIndex: number;
  logins: {
    wargaming?: WargamingLogin;
  };
}

export const App = new Soapstone<App>(
  {
    developerInfo: false,
    autoLoadModels: true,
    reduceMotion: ReduceMotion.Device,
    policiesAgreementIndex: -1,
    logins: {},
  },
  APP_PERSISTENCE,
);
