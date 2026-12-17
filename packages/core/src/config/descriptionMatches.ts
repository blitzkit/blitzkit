// Blitz dev name -> World of Tanks tag
export const DESCRIPTION_MATCHES = new Map([
  // usa
  ["M48A1", "A120_M48A5"],
  ["M4A3E8TU", "A06_M4A3E8_Sherman"],
  ["M4A3E8TUR", "A06_M4A3E8_Sherman"],
  ["M46_CL", "A63_M46_Patton"],
  ["T49_Fearless", "A100_T49"],

  // ussr
  ["R81_IS8_CL", "R81_IS8"],

  // france
  ["F119_Projet_Murat", "F119_Char_Murat"],
  ["F127_ELC_AMX_901_Proto", "F127_AMX_ELC_901"],

  // germany
  ["G148_Elephant", "G37_Ferdinand"],
  ["PzVI_AusfTUR", "G04_PzVI_Tiger_I"],
  ["G165_Erich_Koncept", "G165_Erich_Konzept_I"],
  ["JagdPzIV_AusfBP", "G17_JagdPzIV"],

  // european
  ["Cz08_T-25BPS", "Cz08_T_25"],

  // japan
  ["Ke_Ni_B", "J04_Ke_Ni"],
  ["J39_Type_5_Exp", "J20_Type_2605"],
  ["J29_Ju_Nu_BP", "J44_Type_3_Ju_Nu"],

  // china
  ["Ch60_Type59_spc", "Ch01_Type59"],

  // uk
  ["GB11_Caernarvon_D", "GB11_Caernarvon"],
  ["GB109_GSOR_1008_Fearless", "GB109_GSOR_1008"],
  ["GB21_A27BP", "GB21_Cromwell"],
]);

export const DESCRIPTION_EUROPEAN_NATIONS = [
  "czech",
  "sweden",
  "poland",
  "italy",
];
// longest first, so TUR is stripped before TU can match its prefix
export const DESCRIPTION_DEV_NAME_SUFFIXES = ["tur", "tu", "bp"];
export const DESCRIPTION_MAX_TIER_DIFFERENCE = 2;
export const DESCRIPTION_MIN_NAME_SIMILARITY = 0.5;
