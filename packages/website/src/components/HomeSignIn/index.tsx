import { EnterIcon } from "@radix-ui/react-icons";
import { withLocale } from "../../hocs/withLocale";
import { useStrings } from "../../hooks/useStrings";
import { Link } from "../Link";
import { WargamingLoginDialog } from "../WargamingLoginDialog";

export const HomeSignIn = withLocale(Content);

function Content() {
  const strings = useStrings();

  return (
    <WargamingLoginDialog>
      <Link>
        {strings.website.home.hero.sign_in}
        <EnterIcon />
      </Link>
    </WargamingLoginDialog>
  );
}
