import { createRef } from "react";
import type { Color } from "../ui/color";

// Rows a fresh tier list starts with: S, then A onward
export const TIER_LIST_DEFAULT_ROW_COUNT = 5;

// Colors for the rows in order, before falling back to cycling every color
export const TIER_LIST_ROW_COLORS: Color[] = [
  "tomato",
  "orange",
  "amber",
  "green",
  "blue",
];

// Every color a row can take; all read well under white text
export const TIER_LIST_COLORS: Color[] = [
  "tomato",
  "crimson",
  "pink",
  "plum",
  "purple",
  "violet",
  "indigo",
  "blue",
  "cyan",
  "teal",
  "jade",
  "green",
  "grass",
  "amber",
  "orange",
  "brown",
  "bronze",
];

// Dragging scrolls up to here before scrolling by the screen's edges
export const TIER_LIST_TABLE = createRef<HTMLTableSectionElement>();

// One shared bar showing where a dragged tank would land
export const TIER_LIST_INSERTION_MARKER = createRef<HTMLDivElement>();
