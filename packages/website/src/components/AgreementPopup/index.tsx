import { literalsArray } from "@blitzkit/i18n";
import { useCallback, useEffect, useState } from "react";
import { withErrorWrapper } from "../../hocs/withErrorWrapper";
import { withLocale } from "../../hocs/withLocale";
import { useLocale } from "../../hooks/useLocale";
import { useStrings } from "../../hooks/useStrings";
import { App } from "../../stores/app";
import { CURRENT_POLICIES_AGREEMENT_INDEX } from "../../stores/app/constants";
import { Button } from "../Button";
import { Heading } from "../Heading";
import { LinkI18n } from "../LinkI18n";
import { Text } from "../Text";
import styles from "./index.module.css";

export const AgreementPopup = withLocale(withErrorWrapper(Content));

function Content() {
  const locale = useLocale();
  const strings = useStrings();
  const policiesAgreementIndex = App.use(
    (state) => state.policiesAgreementIndex,
  );
  const agreed = policiesAgreementIndex === CURRENT_POLICIES_AGREEMENT_INDEX;
  const [interacted, setInteracted] = useState(false);

  useEffect(() => {
    function unsubscribe() {
      window.removeEventListener("scroll", interact);
      window.removeEventListener("pointermove", interact);
      window.removeEventListener("pointerdown", interact);
    }

    function interact() {
      setInteracted(true);
      unsubscribe();
    }

    const isLegal = window.location.pathname.includes("/docs/legal/");

    if (!agreed && !isLegal) {
      window.addEventListener("scroll", interact);
      window.addEventListener("pointermove", interact);
      window.addEventListener("pointerdown", interact);
    }

    return unsubscribe;
  }, [agreed]);

  const agree = useCallback(() => {
    App.mutate((draft) => {
      draft.policiesAgreementIndex = CURRENT_POLICIES_AGREEMENT_INDEX;
    });
  }, []);

  if (!interacted || agreed) return null;

  return (
    <div className={styles.overlay}>
      <div className={styles.panel}>
        <div className={styles.content}>
          <div className={styles.text}>
            <Heading size="3">
              {policiesAgreementIndex === -1
                ? strings.website.policies_agreement.title
                : strings.website.policies_agreement.title_changed}
            </Heading>

            <Text>
              {literalsArray(strings.website.policies_agreement.body, {
                privacy_policy: (
                  <LinkI18n
                    key="privacy_policy"
                    locale={locale}
                    href="/docs/legal/privacy-policy"
                  >
                    {strings.website.policies_agreement.privacy_policy}
                  </LinkI18n>
                ),
                terms_of_service: (
                  <LinkI18n
                    key="terms_of_service"
                    locale={locale}
                    href="/docs/legal/terms-of-service"
                  >
                    {strings.website.policies_agreement.terms_of_service}
                  </LinkI18n>
                ),
              })}
            </Text>
          </div>

          <Button onClick={agree}>
            {strings.website.policies_agreement.agree}
          </Button>
        </div>
      </div>
    </div>
  );
}
