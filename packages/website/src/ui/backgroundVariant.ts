import type { Color } from "./color";

export type BackgroundVariant =
  "solid" | "surface" | "soft" | "inverted" | "ghost";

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
  return {
    "data-accent": color,
    "data-variant": variant,
    "data-high-contrast": highContrast || undefined,
  };
}
