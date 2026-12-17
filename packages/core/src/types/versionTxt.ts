// Data/version.txt, like "11.22.0.1379_7407169 release/11.22.0 WOTB_Win7"
export interface VersionTxt {
  // The whole first word, like 11.22.0.1379_7407169; the login server checks it
  build: string;
  major: number;
  minor: number;
  patch: number;
  // The fourth number of the build, like 1379
  buildNumber: number;
  // After the underscore, like 7407169
  revision: number;
  // The second word, like release/11.22.0
  branch: string;
  // The third word, like WOTB_Win7
  target: string;
}
