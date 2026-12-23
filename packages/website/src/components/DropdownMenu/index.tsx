import { literals } from "@blitzkit/i18n";
import { DropdownMenu as _ } from "radix-ui";
import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ComponentProps,
  type MouseEvent,
  type PointerEvent,
} from "react";
import { useStrings } from "../../hooks/useStrings";
import { composeRadixComponents } from "../../ui/compose";
import { ScrollerOrientation } from "../../hooks/useScrollerCurtains";
import { ScrollerCurtains } from "../ScrollerCurtains";
import styles from "./index.module.css";

const composed = composeRadixComponents(_, styles);

interface OpenState {
  open: boolean;
  setOpen: (open: boolean) => void;
}

const OpenContext = createContext<OpenState | null>(null);

// The open state at a touch press, since pressing outside the open content
// closes it before the tap lands
interface Tap {
  wasOpen: boolean;
}

// Tracks open state itself so the trigger can open on a touch tap
function Root({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  ...props
}: ComponentProps<typeof composed.Root>) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const open = openProp ?? uncontrolledOpen;
  const setOpen = useCallback(
    (next: boolean) => {
      setUncontrolledOpen(next);
      onOpenChange?.(next);
    },
    [onOpenChange],
  );

  return (
    <OpenContext.Provider value={{ open, setOpen }}>
      <composed.Root {...props} open={open} onOpenChange={setOpen} />
    </OpenContext.Provider>
  );
}

// Radix opens on press for every pointer, so a finger landing on the trigger
// to scroll opened the menu. Touch and pen wait for a tap instead, which the
// browser cancels once the finger scrolls
function Trigger({
  onPointerDown,
  onClick,
  ...props
}: ComponentProps<typeof composed.Trigger>) {
  const { open, setOpen } = useContext(OpenContext)!;
  const tap = useRef<Tap | null>(null);

  const handlePointerDown = useCallback(
    (event: PointerEvent<HTMLButtonElement>) => {
      onPointerDown?.(event);

      const isMouse = event.pointerType === "mouse";

      tap.current = isMouse ? null : { wasOpen: open };

      if (isMouse) return;

      // Skips Radix's own open on press
      event.preventDefault();
    },
    [onPointerDown, open],
  );

  const handleClick = useCallback(
    (event: MouseEvent<HTMLButtonElement>) => {
      onClick?.(event);

      // Keyboard clicks (no detail) are opened by Radix on key down
      if (tap.current === null || event.detail === 0) return;

      setOpen(!tap.current.wasOpen);

      tap.current = null;
    },
    [onClick, setOpen],
  );

  return (
    <composed.Trigger
      {...props}
      onPointerDown={handlePointerDown}
      onClick={handleClick}
    />
  );
}

// Shared with Select and ContextMenu, whose CSS modules hash classes apart, so
// it is styled through its data attribute
export function Discriminator(props: ComponentProps<"span">) {
  return <span data-discriminator {...props} />;
}

interface CountProps {
  count: number;
}

function Count({ count }: CountProps) {
  const strings = useStrings();

  if (count === 0) return null;

  return (
    <span className={styles.count}>
      {literals(strings.common.units.parentheses, { value: count })}
    </span>
  );
}

// Scrolls the items inside the content's rounded frame so the curtains fade
// them into its background instead of fading the frame itself
function Viewport({ children }: ComponentProps<"div">) {
  return (
    <div className={styles.viewport}>
      {children}
      <ScrollerCurtains orientation={ScrollerOrientation.Vertical} />
    </div>
  );
}

function Content({
  children,
  ...props
}: ComponentProps<typeof composed.Content>) {
  return (
    <composed.Content {...props}>
      <Viewport>{children}</Viewport>
    </composed.Content>
  );
}

function SubContent({
  children,
  ...props
}: ComponentProps<typeof composed.SubContent>) {
  return (
    <composed.SubContent {...props}>
      <Viewport>{children}</Viewport>
    </composed.SubContent>
  );
}

export const DropdownMenu = {
  ...composed,

  Root,
  Trigger,
  Content,
  SubContent,
  Discriminator,
  Count,
};
