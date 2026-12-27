import { api } from "../../api/dynamic";
import { withErrorWrapper } from "../../hocs/withErrorWrapper";
import { withLocale } from "../../hocs/withLocale";
import { useIdOnScreen } from "../../hooks/useIdOnScreen";
import { useStrings } from "../../hooks/useStrings";
import { Tankopedia } from "../../stores/tankopedia";
import { Dialog } from "../Dialog";
import { GearWrenchIcon } from "../GearWrenchIcon";
import { IconButton } from "../IconButton";
import { TankopediaLoadoutSections } from "../TankopediaLoadoutSections";
import styles from "./index.module.css";

const tanks = await api.tanks();

interface TankopediaLoadoutDialogProps {
  id: number;
  // The id of the element holding the inline loadout
  inlineId: string;
}

// Stands in for the inline loadout while it's off screen
export const TankopediaLoadoutDialog = withErrorWrapper(
  withLocale<TankopediaLoadoutDialogProps>(Content),
);

function Content({ id, inlineId }: TankopediaLoadoutDialogProps) {
  Tankopedia.useInitialization(() => tanks.tanks[id], import.meta.env.SSR);

  const strings = useStrings();
  const inlineOnScreen = useIdOnScreen(inlineId);

  return (
    <Dialog.Root>
      <div className={styles.floating} data-visible={!inlineOnScreen}>
        <Dialog.Trigger asChild>
          <IconButton highContrast color="gray" size="prominent">
            <GearWrenchIcon />
          </IconButton>
        </Dialog.Trigger>
      </div>

      <Dialog.Portal>
        <Dialog.Overlay>
          <Dialog.Content>
            <Dialog.Header>
              <Dialog.Title>{strings.tanks.loadout.title}</Dialog.Title>
            </Dialog.Header>

            <Dialog.Body>
              <TankopediaLoadoutSections />
            </Dialog.Body>
          </Dialog.Content>
        </Dialog.Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
