// Links can share a line, which then only speaks for the highlighted ones
export function augmentLineState(
  links: number[],
  installed: Set<number>,
  path?: Set<number>,
) {
  const highlighted = links.filter((id) => path?.has(id));
  const isHighlighted = highlighted.length > 0;
  const shown = isHighlighted ? highlighted : links;
  const isSelected = shown.some((id) => installed.has(id));

  return { isHighlighted, isSelected };
}
