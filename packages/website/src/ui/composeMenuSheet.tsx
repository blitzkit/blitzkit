import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ComponentProps,
  type ComponentType,
  type PropsWithChildren,
} from "react";
import { MenuSheet, MenuSheetContext } from "../components/MenuSheet";
import { MenuSheetBack } from "../components/MenuSheetBack";
import { ScrollerCurtains } from "../components/ScrollerCurtains";
import { useBackClose } from "../hooks/useBackClose";
import { useIsSheet } from "../hooks/useIsSheet";
import { ScrollerOrientation } from "../hooks/useScrollerCurtains";

interface SubState {
  open: boolean;
  trigger: HTMLElement | null;
  setTrigger: (trigger: HTMLElement | null) => void;
  setOpen: (open: boolean) => void;
}

const SubContext = createContext<SubState | null>(null);

interface SheetProps {
  // Whether portrait touch screens show the menu as a sheet instead of by its trigger
  sheet?: boolean;
}

interface MenuParts {
  Portal: ComponentType<any>;
  Content: ComponentType<any>;
  Sub: ComponentType<any>;
  SubTrigger: ComponentType<any>;
  SubContent: ComponentType<any>;
  Item: ComponentType<any>;
}

// Makes a menu's composed Radix parts show as a sheet on portrait touch screens,
// where submenus open as pages of that same sheet
export function composeMenuSheet<Parts extends MenuParts>(
  parts: Parts,
  styles: CSSModuleClasses,
) {
  // Scrolls the items inside the content's rounded frame so the curtains fade
  // them into its background instead of fading the frame itself
  function Viewport({ children }: PropsWithChildren) {
    return (
      <div className={styles.viewport}>
        {children}
        <ScrollerCurtains orientation={ScrollerOrientation.Vertical} />
      </div>
    );
  }

  function Portal(props: ComponentProps<Parts["Portal"]>) {
    const surface = useContext(MenuSheetContext);
    const sheet = useIsSheet();

    if (surface === null || !sheet) return <parts.Portal {...props} />;

    return <parts.Portal {...props} container={surface} />;
  }

  function Content({
    sheet = true,
    children,
    ...props
  }: ComponentProps<Parts["Content"]> & SheetProps) {
    if (!sheet) {
      return (
        <parts.Content {...props} data-sheet={false}>
          <Viewport>{children}</Viewport>
        </parts.Content>
      );
    }

    return (
      <parts.Content {...props} data-sheet>
        <MenuSheet Close={parts.Item}>
          <Viewport>{children}</Viewport>
        </MenuSheet>
      </parts.Content>
    );
  }

  function Sub(props: ComponentProps<Parts["Sub"]>) {
    const [open, setOpen] = useState(false);
    const [trigger, setTrigger] = useState<HTMLElement | null>(null);

    return (
      <SubContext.Provider value={{ open, trigger, setTrigger, setOpen }}>
        <parts.Sub {...props} open={open} onOpenChange={setOpen} />
      </SubContext.Provider>
    );
  }

  function SubTrigger(props: ComponentProps<Parts["SubTrigger"]>) {
    const { setTrigger } = useContext(SubContext)!;

    return <parts.SubTrigger {...props} ref={setTrigger} />;
  }

  function SubContent({
    children,
    ...props
  }: ComponentProps<Parts["SubContent"]>) {
    const { open, trigger, setOpen } = useContext(SubContext)!;
    const inSheet = useContext(MenuSheetContext) !== null;
    const sheet = useIsSheet();

    const handleBack = useCallback(() => setOpen(false), [setOpen]);

    useBackClose(open && inSheet && sheet, handleBack);

    // Hiding the parent's page moves focus out of it, which would close this one
    const handleFocusOutside = useCallback(
      (event: Event) => {
        if (inSheet && sheet) event.preventDefault();
      },
      [inSheet, sheet],
    );

    return (
      <parts.SubContent
        onFocusOutside={handleFocusOutside}
        {...props}
        data-sheet={inSheet}
      >
        {inSheet && sheet && (
          <MenuSheetBack Item={parts.Item} styles={styles} onBack={handleBack}>
            {trigger!.textContent}
          </MenuSheetBack>
        )}

        <Viewport>{children}</Viewport>
      </parts.SubContent>
    );
  }

  return { ...parts, Portal, Content, Sub, SubTrigger, SubContent };
}
