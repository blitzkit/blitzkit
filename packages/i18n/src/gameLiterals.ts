// the game's own strings write their placeholders as %(name), ours as {name}
export function gameLiterals(
  string: string,
  literals: Record<string, string | number>,
) {
  for (const key in literals) {
    string = string.replaceAll(`%(${key})`, `${literals[key]}`);
  }

  return string;
}
