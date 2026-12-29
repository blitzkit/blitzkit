import {
  createContext,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
  type Ref,
} from "react";
import { bindSheetDismiss } from "../../core/bindSheetDismiss";
import { useBackClose } from "../../hooks/useBackClose";
import { useIsSheet } from "../../hooks/useIsSheet";
import { SheetGrabber } from "../SheetGrabber";
import styles from "./index.module.css";

// The open sheet's surface, where submenus mount to become pages of it
export const MenuSheetContext = createContext<HTMLElement | null>(null);

interface CloseProps {
  ref?: Ref<HTMLDivElement>;
  className?: string;
  children?: ReactNode;
}

interface MenuSheetProps {
  children: ReactNode;
  // The menu's own Item primitive, since selecting one closes every level
  Close: ComponentType<CloseProps>;
}

// Wraps the children of a menu's Content, letting it be dragged closed where it
// shows as a sheet. Everywhere else it has no boxes of its own
export function MenuSheet({ children, Close }: MenuSheetProps) {
  const grip = useRef<HTMLDivElement>(null!);
  const [surface, setSurface] = useState<HTMLDivElement | null>(null);
  const sheet = useIsSheet();

  const close = useCallback(() => grip.current.click(), []);

  useBackClose(sheet, close);

  useEffect(() => {
    if (surface === null) return;

    return bindSheetDismiss({
      sheet: surface.parentElement!,
      grip: grip.current,
      surface,
    });
  }, [surface]);

  return (
    <MenuSheetContext.Provider value={surface}>
      <Close ref={grip} className={styles.handle}>
        <SheetGrabber />
      </Close>

      <div ref={setSurface} className={styles.surface}>
        {children}
      </div>
    </MenuSheetContext.Provider>
  );
}
