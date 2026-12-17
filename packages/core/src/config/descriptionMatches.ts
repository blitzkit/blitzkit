// Blitz dev name -> World of Tanks tag
export const DESCRIPTION_MATCHES = new Map([
  // usa
  ["M4_Sherman", "A05_M4_Sherman"],
  ["M48A1", "A120_M48A5"],
  ["M4A3E8TU", "A06_M4A3E8_Sherman"],
  ["M4A3E8TUR", "A06_M4A3E8_Sherman"],
  ["M46_CL", "A63_M46_Patton"],
  ["T49_Fearless", "A100_T49"],

  // ussr
  ["T34_85TUR", "R07_T-34-85"],
  ["R81_IS8_CL", "R81_IS8"],

  // france
  ["F119_Projet_Murat", "F119_Char_Murat"],
  ["F127_ELC_AMX_901_Proto", "F127_AMX_ELC_901"],
  ["F34_ARL_V39_BP", "F34_ARL_V39"],

  // germany
  ["G148_Elephant", "G37_Ferdinand"],
  ["PzVI_AusfTUR", "G04_PzVI_Tiger_I"],
  ["G165_Erich_Koncept", "G165_Erich_Konzept_I"],
  ["JagdPzIV_AusfBP", "G17_JagdPzIV"],
  ["Nashorn_BP", "G40_Nashorn"],

  // european
  ["Cz08_T-25BPS", "Cz08_T_25"],

  // japan
  ["Ke_Ni_B", "J04_Ke_Ni"],
  ["J39_Type_5_Exp", "J20_Type_2605"],
  ["J29_Ju_Nu_BP", "J44_Type_3_Ju_Nu"],

  // china
  ["Ch60_Type59_spc", "Ch01_Type59"],
  ["Type_58TUR", "Ch20_Type58"],
  ["Ch15_59_16_BP", "Ch15_59_16"],
  ["Ch34_WZ-131G_FT_BP", "Ch34_WZ131G_FT"],

  // uk
  ["GB11_Caernarvon_D", "GB11_Caernarvon"],
  ["GB109_GSOR_1008_Fearless", "GB109_GSOR_1008"],
  ["GB21_A27BP", "GB21_Cromwell"],
  ["GB09_Churchill_VII_BP", "GB09_Churchill_VII"],
]);

export const DESCRIPTION_EUROPEAN_NATIONS = [
  "czech",
  "sweden",
  "poland",
  "italy",
];
export const DESCRIPTION_MAX_TIER_DIFFERENCE = 2;
export const DESCRIPTION_MIN_NAME_SIMILARITY = 0.5;
