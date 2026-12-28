import type { ReactNode } from "react";
import { Heading } from "../Heading";
import styles from "./index.module.css";

interface TankopediaMetaTanksProps {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}

export function TankopediaMetaTanks({
  title,
  action,
  children,
}: TankopediaMetaTanksProps) {
  return (
    <section className={styles["meta-tanks"]}>
      <div className={styles.header}>
        <Heading size="4">{title}</Heading>
        {action}
      </div>

      <div className={styles.cards}>{children}</div>
    </section>
  );
}
