const HIGHLIGHT = /%\(highlight_(?:start|end)\)/g;
const PLACEHOLDER = /([+-]?)%\((\w+)\)(\s*(?:%(?!\()|°))?/g;

// Null if a number is missing from the game files because the client computes it
export function fillDescription(
  text: string,
  render: (name: string, sign: string, unit: string) => string | null,
) {
  let isComplete = true;

  const filled = text
    .replaceAll(HIGHLIGHT, "")
    .replaceAll(PLACEHOLDER, (_, sign: string, name: string, unit = "") => {
      const rendered = render(name, sign, unit);

      if (rendered === null) {
        isComplete = false;

        return "";
      }

      return `${sign}${rendered}${unit}`;
    })
    .replaceAll("%%", "%")
    .replaceAll("\\n", "\n")
    .trim();

  return isComplete ? filled : null;
}
