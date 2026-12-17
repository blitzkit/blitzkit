import type { ColorWithBW } from "./color";

export interface TextVariantProps {
  weight?: "light" | "regular" | "medium" | "bold" | "black";
  lowContrast?: boolean;
  size?: "regular" | "minor" | "major";
  align?: "left" | "center" | "right";
  color?: ColorWithBW;
}

// Pairs with textVariant.module.css, which the element composes
export function textVariantAttributes({
  weight,
  lowContrast,
  size = "regular",
  align = "left",
  color = "gray",
}: TextVariantProps) {
  return {
    "data-accent": color === "gray" ? undefined : color,
    "data-low-contrast": lowContrast || undefined,
    "data-size": size === "regular" ? undefined : size,
    "data-weight": weight,
    "data-align": align === "left" ? undefined : align,
  };
}
