import type { ComponentProps } from "react";

export function MapViewIconModel(props: ComponentProps<"svg">) {
  return (
    <svg viewBox="0 0 48 32" fill="none" {...props}>
      <path d="M24 4 L44 14 L24 24 L4 14 Z" fill="currentColor" opacity="0.9" />
      <path
        d="M4 14 L24 24 L24 30 L4 20 Z"
        fill="currentColor"
        opacity="0.55"
      />
      <path
        d="M44 14 L24 24 L24 30 L44 20 Z"
        fill="currentColor"
        opacity="0.35"
      />
      <path
        d="M11 14 L17 9 L21 12 L27 7 L35 13"
        stroke="black"
        strokeOpacity="0.45"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}
