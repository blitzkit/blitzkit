import {
  useCallback,
  useRef,
  type ComponentProps,
  type ComponentType,
} from "react";
import { useBackClose } from "../../hooks/useBackClose";

interface DialogBackCloseProps {
  // The surface's own closing primitive
  Close: ComponentType<ComponentProps<"button">>;
}

// Rendered inside a dialog-like surface's content, so it's only mounted while
// the surface is open
export function DialogBackClose({ Close }: DialogBackCloseProps) {
  const button = useRef<HTMLButtonElement>(null!);
  const close = useCallback(() => button.current.click(), []);

  useBackClose(true, close);

  return <Close ref={button} type="button" hidden />;
}
