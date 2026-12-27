import { localizeHref } from "../../core/i18n/localizeHref";
import { Link, type LinkProps } from "../Link";

export interface LinkI18n extends LinkProps {
  locale: string;
}

export function LinkI18n({ locale, href, ...props }: LinkI18n) {
  return <Link href={localizeHref(`${href}`, locale)} {...props} />;
}
