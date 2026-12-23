import { REGIONS, type Region } from "@blitzkit/core";
import { assertSecret } from "@blitzkit/vfs/src/assertSecret";
import type { ReactNode } from "react";
import { useStrings } from "../../hooks/useStrings";
import { Button } from "../Button";
import { Dialog } from "../Dialog";
import styles from "./index.module.css";

interface WargamingLoginDialogProps {
  // The trigger, opening the region picker when pressed
  children: ReactNode;
}

// Built on press, since it returns to the page the user is on
function loginURL(region: Region) {
  const applicationId = assertSecret(
    import.meta.env.PUBLIC_WARGAMING_APPLICATION_ID,
  );
  const redirect = encodeURIComponent(
    `${location.origin}/auth/wargaming?return=${location.origin}${location.pathname}`,
  );

  return `https://api.worldoftanks.${region}/wot/auth/login/?application_id=${applicationId}&redirect_uri=${redirect}`;
}

export function WargamingLoginDialog({ children }: WargamingLoginDialogProps) {
  const strings = useStrings();

  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>{children}</Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay>
          <Dialog.Content data-size="minor">
            <Dialog.Header>
              <Dialog.Title>{strings.sign_in.title}</Dialog.Title>
            </Dialog.Header>

            <Dialog.Body>
              <div className={styles.regions}>
                {REGIONS.map((region) => (
                  <Button
                    key={region}
                    color="red"
                    onClick={() => {
                      location.href = loginURL(region);
                    }}
                  >
                    {strings.common.regions.normal[region]}
                  </Button>
                ))}
              </div>
            </Dialog.Body>
          </Dialog.Content>
        </Dialog.Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
