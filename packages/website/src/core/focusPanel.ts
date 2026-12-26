// Radix focuses the first control otherwise. The panel takes the focus instead
// of nothing, since Tab is only trapped while the focus is inside of it
export function focusPanel(event: Event) {
  const panel = event.currentTarget as HTMLElement;

  event.preventDefault();
  panel.focus({ preventScroll: true });
}
