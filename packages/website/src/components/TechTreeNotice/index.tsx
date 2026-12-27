import { literalsArray } from "@blitzkit/i18n/src/literals";
import { EnterIcon, ExclamationTriangleIcon } from "@radix-ui/react-icons";
import { withLocale } from "../../hocs/withLocale";
import { useStrings } from "../../hooks/useStrings";
import { Callout } from "../Callout";
import { Link } from "../Link";
import { WargamingLoginDialog } from "../WargamingLoginDialog";
import styles from "./index.module.css";

export const TechTreeNotice = withLocale(Content);

function Content() {
  const strings = useStrings();

  return (
    <div className={styles.notice}>
      <Callout className={styles["signed-out"]} icon={<EnterIcon />}>
        {literalsArray(strings.tech_tree.sign_in.body, {
          link: (
            <WargamingLoginDialog key="link">
              <Link underline="always">{strings.tech_tree.sign_in.link}</Link>
            </WargamingLoginDialog>
          ),
        })}
      </Callout>

      <Callout
        className={styles["signed-in"]}
        color="amber"
        icon={<ExclamationTriangleIcon />}
      >
        {strings.tech_tree.inaccurate}
      </Callout>
    </div>
  );
}
