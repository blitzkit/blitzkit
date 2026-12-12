import type { Color } from "./color";

export type BackgroundVariant =
  "solid" | "surface" | "soft" | "inverted" | "ghost" | "outline";

// Bright accents whose solid fill needs dark text
export const LIGHT_TEXT_COLORS = new Set<Color>([
  "gold",
  "bronze",
  "teal",
  "grass",
  "amber",
  "plum",
  "pink",
  "brown",
  "crimson",
  "jade",
  "tomato",
]);

interface BackgroundVariantAttributesOptions {
  variant: BackgroundVariant;
  color?: Color;
  highContrast?: boolean;
}

// Pairs with backgroundVariant.module.css, which the element composes
export function backgroundVariantAttributes({
  variant,
  color,
  highContrast,
}: BackgroundVariantAttributesOptions) {
  const lightText =
    variant === "solid" && color !== undefined && LIGHT_TEXT_COLORS.has(color);

  return {
    "data-accent": color,
    "data-variant": variant,
    "data-light-text": lightText || undefined,
    "data-high-contrast": highContrast || undefined,
  };
}
