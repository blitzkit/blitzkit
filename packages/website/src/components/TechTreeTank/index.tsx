import { ResourceType, tankIcon } from "@blitzkit/core";
import { TankType, type TankDefinition } from "@blitzkit/protos";
import { CheckIcon } from "@radix-ui/react-icons";
import { useCallback, type MouseEvent } from "react";
import { localizeHref } from "../../core/i18n/localizeHref";
import { useLocale } from "../../hooks/useLocale";
import { useUnwrapper } from "../../hooks/useUnwrapper";
import type { Color } from "../../ui/color";
import { Button } from "../Button";
import { ClassIcon } from "../ClassIcon";
import { CurrencyAmount } from "../CurrencyAmount";
import { LazyImage } from "../LazyImage";
import { TechTreeFlag } from "../TechTreeFlag";
import styles from "./index.module.css";

interface TechTreeTankProps {
  tank: TankDefinition;
  // Part of any highlighted route, the selected tank included
  onRoute: boolean;
  onActiveRoute: boolean;
  selected: boolean;
  // Looks like an owned tank in the game: the nation's flag behind it and a
  // check mark
  researched: boolean;
  onSelect: (tank: number) => void;
}

export function TechTreeTank({
  tank,
  onRoute,
  onActiveRoute,
  selected,
  researched,
  onSelect,
}: TechTreeTankProps) {
  const locale = useLocale();
  const unwrap = useUnwrapper();

  const name = unwrap(tank.name!);
  const isPremium = tank.type === TankType.TANK_TYPE_PREMIUM;
  const cost = tank.research_cost?.research_cost_type;
  const credits =
    tank.type === TankType.TANK_TYPE_RESEARCHABLE ? tank.price!.value : 0;
  const costColor = onActiveRoute ? "black" : undefined;

  let color: Color | undefined = "gray";

  if (isPremium) {
    color = "amber";
  } else if (onRoute) {
    // Falls back to the page's accent
    color = undefined;
  }

  // The first click highlights the routes, the next one follows the link
  const handleClick = useCallback(
    (event: MouseEvent) => {
      const opensElsewhere =
        event.ctrlKey || event.metaKey || event.shiftKey || event.altKey;

      if (selected || opensElsewhere) return;

      event.preventDefault();
      onSelect(tank.id);
    },
    [tank, selected, onSelect],
  );

  return (
    <Button
      asChild
      className={styles.tank}
      variant={onActiveRoute ? "solid" : "soft"}
      color={color}
      highContrast={onRoute || !isPremium}
      radius="2"
      evenPadding
      data-selected={selected}
    >
      <a
        href={localizeHref(`/tanks/${tank.slug}`, locale)}
        onClick={handleClick}
      >
        {researched && (
          <TechTreeFlag className={styles.flag} nation={tank.nation} />
        )}

        {onActiveRoute && <div className={styles.tint} />}

        <LazyImage
          className={styles.image}
          alt={name}
          src={tankIcon(tank.id)}
        />

        <span className={styles.info}>
          {cost?.$case === "xp" && (
            <CurrencyAmount
              compact
              lowContrast
              size="minor"
              color={costColor}
              currency={{ name: ResourceType.Xp, amount: cost.value }}
            />
          )}

          {credits > 0 && (
            <CurrencyAmount
              compact
              lowContrast
              size="minor"
              color={costColor}
              currency={{ name: ResourceType.Credits, amount: credits }}
            />
          )}

          <span className={styles.name}>
            <ClassIcon class={tank.class} className={styles["class-icon"]} />
            <span className={styles.text}>{name}</span>
            {researched && <CheckIcon className={styles.check} />}
          </span>
        </span>
      </a>
    </Button>
  );
}
