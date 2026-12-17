import { tankIcon } from "@blitzkit/core";
import { TankType, type TankDefinition } from "@blitzkit/protos";
import type { ComponentProps } from "react";
import { useLocale } from "../../hooks/useLocale";
import { useUnwrapper } from "../../hooks/useUnwrapper";
import { ClassIcon } from "../ClassIcon";
import { ExperimentIcon } from "../ExperimentIcon";
import { LazyImage } from "../LazyImage";
import { LinkI18n } from "../LinkI18n";
import { classNames } from "../../ui/classNames";
import { Table } from "../Table";
import styles from "./index.module.css";

interface TableTankLinkProps extends ComponentProps<"th"> {
  tank: TankDefinition;
}

export function TableTankLink({
  tank,
  className,
  ...props
}: TableTankLinkProps) {
  const locale = useLocale();
  const unwrap = useUnwrapper();
  const name = unwrap(tank.name!);

  return (
    <Table.RowHeader
      {...props}
      className={classNames(styles["row-header"], className)}
    >
      <LinkI18n
        locale={locale}
        href={`/tanks/${tank.slug}`}
        className={styles.tank}
        color={
          tank.type === TankType.TANK_TYPE_COLLECTOR
            ? "blue"
            : tank.type === TankType.TANK_TYPE_PREMIUM
              ? "amber"
              : "gray"
        }
        highContrast={tank.type === TankType.TANK_TYPE_RESEARCHABLE}
      >
        <LazyImage
          alt={name}
          src={tankIcon(tank.id)}
          draggable={false}
          className={styles.icon}
        />

        <ClassIcon class={tank.class} className={styles.glyph} />
        {tank.testing && <ExperimentIcon className={styles.glyph} />}

        <span className={styles.name}>{name}</span>
      </LinkI18n>
    </Table.RowHeader>
  );
}
