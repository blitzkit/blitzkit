import type { ComponentType } from "react";

export enum PanelVariant {
  Solid = "solid",
  Bare = "bare",
}

export interface PanelVariantProps {
  variant?: PanelVariant;
}

// Pairs with panelVariant.module.css, which the wrapped part composes
export function withPanelVariant<Props extends object>(
  Component: ComponentType<Props>,
) {
  return function ({
    variant = PanelVariant.Solid,
    ...props
  }: Props & PanelVariantProps) {
    return <Component {...(props as Props)} data-variant={variant} />;
  };
}
