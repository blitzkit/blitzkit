// Keys of tanks only bots drive
export const BOT_TANK_PATTERN = /^.+((tutorial_bot(\d+)?)|(TU))$/;

// Ends the slugs of tanks that share a name with one of another nation
export const NATION_SLUG_DISCRIMINATORS = new Map([
  ["china", "cn"],
  ["european", "eu"],
  ["france", "fr"],
  ["germany", "de"],
  ["japan", "jp"],
  ["other", "ot"],
  ["uk", "gb"],
  ["usa", "us"],
  ["ussr", "ru"],
]);

// HACK: tanks whose files name the wrong gun model, by ID
export const GUN_MODEL_OVERRIDES = new Map([[30497, 2]]);
