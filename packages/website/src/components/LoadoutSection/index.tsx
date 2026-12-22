import type { ComponentProps, ReactNode } from "react";
import { classNames } from "../../ui/classNames";
import { Heading } from "../Heading";
import styles from "./index.module.css";

interface LoadoutSectionProps extends Omit<ComponentProps<"div">, "title"> {
  title: ReactNode;
  actions?: ReactNode;
}

export function LoadoutSection({
  title,
  actions,
  className,
  children,
  ...props
}: LoadoutSectionProps) {
  return (
    <div className={classNames(styles.section, className)} {...props}>
      <div className={styles.header}>
        <Heading size="4">{title}</Heading>

        {actions && <div className={styles.actions}>{actions}</div>}
      </div>

      {children}
    </div>
  );
}
