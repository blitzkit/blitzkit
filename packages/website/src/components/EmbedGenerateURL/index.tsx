import { type AccountListItem } from "@blitzkit/core";
import { literals } from "@blitzkit/i18n";
import { CaretLeftIcon, Link2Icon } from "@radix-ui/react-icons";
import { useState } from "react";
import { stringify } from "urlon";
import type { EMBED_CONFIGURATIONS } from "../../config/embeds";
import { useStrings } from "../../hooks/useStrings";
import { EmbedState, type EmbedStateStore } from "../../stores/embedState";
import { Button } from "../Button";
import { CopyButton } from "../CopyButton";
import { Dialog } from "../Dialog";
import { PlayerSearch } from "../PlayerSearch";
import styles from "./index.module.css";

interface EmbedGenerateURLProps {
  embed: keyof typeof EMBED_CONFIGURATIONS;
}

export function EmbedGenerateURL({ embed }: EmbedGenerateURLProps) {
  const [searchDialogOpen, setSearchDialogOpen] = useState(false);
  const [copyDialogOpen, setCopyDialogOpen] = useState(false);
  const [copyUser, setCopyUser] = useState<AccountListItem | null>(null);
  const strings = useStrings();
  const generateStrings = strings.embed.configuration.export.generate;

  return (
    <>
      <Dialog.Root open={searchDialogOpen} onOpenChange={setSearchDialogOpen}>
        <Dialog.Trigger asChild>
          <Button>
            <Link2Icon />
            {generateStrings.button}
          </Button>
        </Dialog.Trigger>

        <Dialog.Portal>
          <Dialog.Overlay>
            <Dialog.Content className={styles.content}>
              <Dialog.Header>
                <Dialog.Title>{generateStrings.title}</Dialog.Title>
                <Dialog.Description>
                  {generateStrings.subtitle}
                </Dialog.Description>
              </Dialog.Header>

              <Dialog.Body>
                <PlayerSearch
                  limit={12}
                  onSelect={(player) => {
                    setCopyUser(player);
                    setCopyDialogOpen(true);
                    setSearchDialogOpen(false);
                  }}
                />
              </Dialog.Body>

              <Dialog.Actions>
                <Dialog.Close asChild>
                  <Button color="red" variant="surface">
                    {generateStrings.cancel}
                  </Button>
                </Dialog.Close>
              </Dialog.Actions>
            </Dialog.Content>
          </Dialog.Overlay>
        </Dialog.Portal>
      </Dialog.Root>

      <Dialog.Root open={copyDialogOpen} onOpenChange={setCopyDialogOpen}>
        <Dialog.Portal>
          <Dialog.Overlay>
            <Dialog.Content className={styles.content}>
              <Dialog.Header>
                <Dialog.Title>{generateStrings.success.title}</Dialog.Title>
                <Dialog.Description>
                  {literals(generateStrings.success.info, {
                    name: copyUser?.nickname,
                  })}
                </Dialog.Description>
              </Dialog.Header>

              <Dialog.Actions>
                <Button
                  variant="surface"
                  onClick={() => {
                    setCopyDialogOpen(false);
                    setSearchDialogOpen(true);
                  }}
                >
                  <CaretLeftIcon />
                  {generateStrings.success.back}
                </Button>
                <CopyButton
                  copy={() => {
                    if (!copyUser) return;

                    const shallowState: EmbedStateStore = {};

                    Object.entries(EmbedState.state).forEach(([key, value]) => {
                      if (value !== EmbedState.initial[key]) {
                        shallowState[key] = value;
                      }
                    });

                    const searchParams = new URLSearchParams({
                      id: `${copyUser.account_id}`,
                      state: stringify(shallowState),
                    });

                    setSearchDialogOpen(false);
                    setCopyDialogOpen(false);

                    return `${
                      location.origin
                    }/embed/${embed}/host?${searchParams.toString()}`;
                  }}
                >
                  <Link2Icon />
                  {generateStrings.success.copy}
                </CopyButton>
              </Dialog.Actions>
            </Dialog.Content>
          </Dialog.Overlay>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
