import { useStrings } from "../../hooks/useStrings";
import { AlertDialog } from "../AlertDialog";
import { Button } from "../Button";

interface SessionNoCCDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// Shown when the player's tank stats come back hidden, as they do for CC accounts
export function SessionNoCCDialog({
  open,
  onOpenChange,
}: SessionNoCCDialogProps) {
  const strings = useStrings();

  return (
    <AlertDialog.Root open={open} onOpenChange={onOpenChange}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay>
          <AlertDialog.Content>
            <AlertDialog.Title>{strings.session.no_cc.title}</AlertDialog.Title>
            <AlertDialog.Description>
              {strings.session.no_cc.body}
            </AlertDialog.Description>

            <AlertDialog.Actions>
              <AlertDialog.Cancel asChild>
                <Button>{strings.session.no_cc.alright}</Button>
              </AlertDialog.Cancel>
            </AlertDialog.Actions>
          </AlertDialog.Content>
        </AlertDialog.Overlay>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
