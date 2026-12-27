export enum FlagStyle {
  Circle = "circle",
  Faded = "faded",
  Scratched = "scratched",
}

export const FLAGS_DIRECTORY = "Data/Gfx/Lobby/flags";

export const FLAG_SPRITES = new Map([
  [FlagStyle.Circle, { kind: "profile-stat", suffix: "" }],
  [FlagStyle.Faded, { kind: "tank-node", suffix: "@2x" }],
  [FlagStyle.Scratched, { kind: "tutor-tank", suffix: "" }],
]);
