import type { ComponentProps } from "react";

export function TechTreeBattlesIcon(props: ComponentProps<"svg">) {
  return (
    <svg
      width="32"
      height="32"
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      <path
        d="M4.2 4H8.2L16 11.8L23.8 4H27.8V7.9L12.3 23.4L14.3 25.2V26.4L12.3 27.4L4.2 20.6V17H5.2L8 19.5L12 15.5L4.2 7.9V4Z"
        fill="currentColor"
      />
      <path
        d="M17.2 19.3L19.7 17H21.4L23.7 19.4L26.6 17H27.8V20.4L20.7 27.3L19.2 26.6V25.2L21.2 23.4L17.2 19.3Z"
        fill="currentColor"
      />
      <path
        d="M5.4 24H6.4L7.9 25.2V26.2L5 29H3V27L5.4 24Z"
        fill="currentColor"
      />
      <path
        d="M26.6 24H25.6L24.1 25.2V26.2L27 29H29V27L26.6 24Z"
        fill="currentColor"
      />
    </svg>
  );
}
