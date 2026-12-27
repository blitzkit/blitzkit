// Mirrored by the media queries in the styles of SheetBody, Dialog, MenuSheet,
// DropdownMenu, Popover, StickyControls, TankopediaCamouflageDrawer and
// ui/sheetMotion
export const SHEET_MEDIA = "(pointer: coarse) and (orientation: portrait)";

// Pixels a press on a grip can wander before it's a drag instead of a tap
export const SHEET_DRAG_SLOP = 6;

// Milliseconds of travel at the release velocity that decide where a flick lands
export const SHEET_PROJECTION = 200;

// Milliseconds of holding still after which a release no longer counts as a flick
export const SHEET_FLICK_TIMEOUT = 80;

// Fraction of a dialog's height it has to be dragged down by to close
export const SHEET_DISMISS_RATIO = 1 / 3;
