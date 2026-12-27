import { alias } from "@blitzkit/core";
import { useLayoutEffect, useRef } from "react";
import { api } from "../../api/dynamic";
import { useStrings } from "../../hooks/useStrings";
import { Button } from "../Button";
import { LazyImage } from "../LazyImage";
import { ScrollerCurtains } from "../ScrollerCurtains";
import styles from "./index.module.css";

const gameDefinitions = await api.game();

interface TechTreeNationsProps {
  nation: string;
  onNationChange: (nation: string) => void;
}

export function TechTreeNations({
  nation: selected,
  onNationChange,
}: TechTreeNationsProps) {
  const strings = useStrings();
  const scroller = useRef<HTMLDivElement>(null);

  // TechTreeScrollPreflight does the same before hydration
  useLayoutEffect(() => {
    const button = scroller.current!.querySelector<HTMLElement>(
      `[data-shown-for="${selected}"]`,
    )!;

    scroller.current!.scrollLeft =
      button.offsetLeft +
      button.offsetWidth / 2 -
      scroller.current!.clientWidth / 2;
  }, [selected]);

  return (
    <div ref={scroller} id="tech-tree-nations" className={styles.scroller}>
      <ScrollerCurtains />

      <div className={styles.nations}>
        {gameDefinitions.nations.map((nation) => {
          const name =
            strings.common.nations[
              nation as keyof typeof strings.common.nations
            ];
          const flag = alias("api", `nations/${nation}/flags/circle.webp`);

          // Both looks are rendered and TechTreePreflight's rules show one, so
          // the url's nation is marked before hydration
          return [true, false].map((isSelected) => (
            <Button
              key={`${nation}-${isSelected}`}
              variant={isSelected ? "solid" : "soft"}
              color={isSelected ? undefined : "gray"}
              highContrast={isSelected}
              data-shown-for={isSelected ? nation : undefined}
              data-hidden-for={isSelected ? undefined : nation}
              onClick={() => onNationChange(nation)}
            >
              <LazyImage alt={name} src={flag} />
              {name}
            </Button>
          ));
        })}
      </div>
    </div>
  );
}
