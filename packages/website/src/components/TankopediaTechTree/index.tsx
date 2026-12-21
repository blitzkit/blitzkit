import { ResourceType } from "@blitzkit/core";
import { literals } from "@blitzkit/i18n/src/literals";
import { CaretLeftIcon, CaretRightIcon, PlusIcon } from "@radix-ui/react-icons";
import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { api } from "../../api/dynamic";
import { researchXp } from "../../core/blitzkit/researchXp";
import { techTreeLines } from "../../core/blitzkit/techTreeLines";
import { withErrorWrapper } from "../../hocs/withErrorWrapper";
import { withLocale } from "../../hocs/withLocale";
import { useStrings } from "../../hooks/useStrings";
import { Tankopedia } from "../../stores/tankopedia";
import { CurrencyAmount } from "../CurrencyAmount";
import { IconButton } from "../IconButton";
import { ScrollerOrientation } from "../../hooks/useScrollerCurtains";
import { ScrollArea } from "../ScrollArea";
import { TankopediaTechTreeNode } from "../TankopediaTechTreeNode";
import { Text } from "../Text";
import styles from "./index.module.css";

interface TankopediaTechTreeProps {
  id: number;
}

const tanks = await api.tanks();

export const TankopediaTechTree = withErrorWrapper(
  withLocale<TankopediaTechTreeProps>(Content),
);

function Content({ id }: TankopediaTechTreeProps) {
  Tankopedia.useInitialization(() => tanks.tanks[id], import.meta.env.SSR);

  const strings = useStrings();
  const container = useRef<HTMLDivElement>(null!);
  const lines = useMemo(() => techTreeLines(tanks, id), [id]);
  const [lineIndex, setLineIndex] = useState(0);

  const tank = tanks.tanks[id];
  const line = lines[lineIndex];
  const totalXp = line.reduce((xp, id) => xp + researchXp(tanks.tanks[id]), 0);
  const totalCredits = line.reduce(
    (credits, id) => credits + tanks.tanks[id].price!.value,
    0,
  );

  const previousLine = useCallback(() => {
    setLineIndex((lineIndex) => (lineIndex - 1 + lines.length) % lines.length);
  }, [lines]);
  const nextLine = useCallback(() => {
    setLineIndex((lineIndex) => (lineIndex + 1) % lines.length);
  }, [lines]);

  useEffect(() => {
    container.current.scrollLeft = container.current.scrollWidth;
  }, [line]);

  return (
    <section className={styles["tech-tree"]}>
      <ScrollArea
        scrollbars={ScrollerOrientation.Horizontal}
        viewportRef={container}
        viewportId="tankopedia-tech-tree-scroller"
      >
        <div className={styles.line}>
          {line.map((nodeId, index) => {
            const last = index === line.length - 1;
            const nextIds = last
              ? tanks.tanks[nodeId].successors
              : [line[index + 1]];

            return (
              <Fragment key={nodeId}>
                {index > 0 && <Arrow />}

                <TankopediaTechTreeNode
                  id={nodeId}
                  nextIds={nextIds}
                  highlight={last}
                />
              </Fragment>
            );
          })}

          {tank.successors.length > 0 && <Arrow />}

          {tank.successors.map((successor, index) => (
            <Fragment key={successor}>
              {index > 0 && (
                <Text lowContrast>
                  <PlusIcon />
                </Text>
              )}

              <TankopediaTechTreeNode id={successor} />
            </Fragment>
          ))}
        </div>
      </ScrollArea>

      <div className={styles.footer}>
        {tank.tier > 1 && (
          <div className={styles.totals}>
            <CurrencyAmount
              lowContrast
              currency={{ name: ResourceType.Xp, amount: totalXp }}
            />
            <CurrencyAmount
              lowContrast
              currency={{ name: ResourceType.Credits, amount: totalCredits }}
            />
          </div>
        )}

        {lines.length > 1 && (
          <div className={styles.routes}>
            <IconButton size="minor" variant="surface" onClick={previousLine}>
              <CaretLeftIcon />
            </IconButton>

            <Text>
              {literals(strings.tanks.tech_tree.route, {
                index: lineIndex + 1,
                count: lines.length,
              })}
            </Text>

            <IconButton size="minor" variant="surface" onClick={nextLine}>
              <CaretRightIcon />
            </IconButton>
          </div>
        )}
      </div>
    </section>
  );
}

function Arrow() {
  return (
    <Text lowContrast>
      <CaretRightIcon />
    </Text>
  );
}
