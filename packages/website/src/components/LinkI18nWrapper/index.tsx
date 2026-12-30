import { localizeHref } from "../../core/i18n/localizeHref";
import { LinkWrapper, type LinkWrapperProps } from "../LinkWrapper";
import styles from "./index.module.css";

export interface LinkI18nWrapperProps extends LinkWrapperProps {
  locale: string;
}

export function LinkI18nWrapper({
  locale,
  href,
  ...props
}: LinkI18nWrapperProps) {
  return (
    <LinkWrapper
      className={styles.wrapper}
      href={localizeHref(`${href}`, locale)}
      {...props}
    />
  );
}
