import type { ColorWithBW } from "./color";

export interface TextVariantProps {
  weight?: "light" | "regular" | "medium" | "bold" | "black";
  lowContrast?: boolean;
  size?: "regular" | "minor" | "major";
  align?: "left" | "center" | "right";
  color?: ColorWithBW;
  prettyWrap?: boolean;
  relaxed?: boolean;
}

// Pairs with textVariant.module.css, which the element composes
export function textVariantAttributes({
  weight,
  lowContrast,
  size = "regular",
  align = "left",
  color = "gray",
  prettyWrap,
  relaxed,
}: TextVariantProps) {
  return {
    "data-accent": color === "gray" ? undefined : color,
    "data-low-contrast": lowContrast || undefined,
    "data-size": size === "regular" ? undefined : size,
    "data-weight": weight,
    "data-align": align === "left" ? undefined : align,
    "data-pretty-wrap": prettyWrap || undefined,
    "data-relaxed": relaxed || undefined,
  };
}
