import { Soapstone } from "soapstone";

export interface WargamingLogin {
  token: string;
  id: number;
  expires: number;
}

export enum ReduceMotion {
  Device,
  On,
  Off,
}

export interface App {
  developerMode: boolean;
  autoLoadModels: boolean;
  reduceMotion: ReduceMotion;
  policiesAgreementIndex: number;
  logins: {
    wargaming?: WargamingLogin;
  };
}

export const App = new Soapstone<App>(
  {
    developerMode: false,
    autoLoadModels: true,
    reduceMotion: ReduceMotion.Device,
    policiesAgreementIndex: -1,
    logins: {},
  },
  "app-2",
);
