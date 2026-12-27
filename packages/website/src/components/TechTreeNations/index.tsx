import { alias } from "@blitzkit/core";
import { useLayoutEffect, useRef } from "react";
import { api } from "../../api/dynamic";
import { ScrollerOrientation } from "../../hooks/useScrollerCurtains";
import { useStrings } from "../../hooks/useStrings";
import { Button } from "../Button";
import { LazyImage } from "../LazyImage";
import { ScrollArea } from "../ScrollArea";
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
  const scroller = useRef<HTMLDivElement>(null!);

  // TechTreeScrollPreflight does the same before hydration
  useLayoutEffect(() => {
    const button = scroller.current.querySelector<HTMLElement>(
      `[data-shown-for="${selected}"]`,
    )!;

    scroller.current.scrollLeft =
      button.offsetLeft +
      button.offsetWidth / 2 -
      scroller.current.clientWidth / 2;
  }, [selected]);

  return (
    <ScrollArea
      className={styles.scroller}
      scrollbars={ScrollerOrientation.Horizontal}
      viewportRef={scroller}
      viewportId="tech-tree-nations"
      hideScrollbars
    >
      <div className={styles.content}>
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
    </ScrollArea>
  );
}
