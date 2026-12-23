const HIGHLIGHT = /%\(highlight_(?:start|end)\)/g;

/**
 * A number the client fills in, like `+%(name)%`. Captures:
 *
 * 1. sign: `+`, `-` or empty
 * 2. name: the key to look the number up by
 * 3. unit: `%` or `°` with any space before it, or undefined. A `%` followed by
 *    `(` is not a unit, it starts the next placeholder (`%(a)%(b)`)
 */
const PLACEHOLDER = /([+-]?)%\((\w+)\)(\s*(?:%(?!\()|°))?/g;

/**
 * Fills the placeholders of a game string and strips its highlight markers.
 *
 * `render` must not repeat the sign and unit written in the string: they are
 * passed in for context (a `%` unit can mean the number is a fraction) and put
 * back around the result. It returns null when the number is missing from the
 * game files because the client computes it, which makes the whole description
 * null rather than leaving a gap in it.
 */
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
