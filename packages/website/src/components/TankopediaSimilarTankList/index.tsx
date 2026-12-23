import { romanize } from "@blitzkit/core";
import { literals } from "@blitzkit/i18n/src/literals";
import { CaretDownIcon, DotFilledIcon } from "@radix-ui/react-icons";
import { useMemo, useState } from "react";
import { api } from "../../api/dynamic";
import { withErrorWrapper } from "../../hocs/withErrorWrapper";
import { withLocale } from "../../hocs/withLocale";
import { useStrings } from "../../hooks/useStrings";
import { rankedTanks } from "../../tankopedia/similarTanks";
import { SimilarTankMode } from "../../types/similarTankMode";
import { SimilarTankScope } from "../../types/similarTankScope";
import { Heading } from "../Heading";
import { IncrementalLoader } from "../IncrementalLoader";
import { ScrollerCurtains } from "../ScrollerCurtains";
import { Select } from "../Select";
import { TankopediaSimilarTankCard } from "../TankopediaSimilarTankCard";
import styles from "./index.module.css";

interface TankopediaSimilarTankListProps {
  id: number;
}

const tanks = await api.tanks();

export const TankopediaSimilarTankList = withErrorWrapper(
  withLocale<TankopediaSimilarTankListProps>(Content),
);

function Content({ id }: TankopediaSimilarTankListProps) {
  const strings = useStrings();
  const tank = tanks.tanks[id];
  const tier = romanize(tank.tier);
  const [mode, setMode] = useState(SimilarTankMode.Similar);
  const [scope, setScope] = useState(SimilarTankScope.AllTiers);

  const data = useMemo(() => {
    const ranked = rankedTanks(tank, scope);
    const ordered =
      mode === SimilarTankMode.Dissimilar ? ranked.toReversed() : ranked;

    return ordered.map(({ id, similarity }) => ({
      key: `${id}`,
      id,
      percentage: Math.round(similarity * 100),
    }));
  }, [tank, scope, mode]);

  // Select.Value gets its label as children so it renders before hydration
  return (
    <section id="similar-tanks" className={styles["similar-tank-list"]}>
      <div className={styles.header}>
        <Heading size="3">{strings.tanks.similar.title}</Heading>

        <div className={styles.controls}>
          <Select.Root
            value={mode}
            onValueChange={(value) => setMode(value as SimilarTankMode)}
          >
            <Select.Trigger variant="ghost">
              <Select.Value>{strings.tanks.similar.mode[mode]}</Select.Value>

              <Select.Icon>
                <CaretDownIcon />
              </Select.Icon>
            </Select.Trigger>

            <Select.Portal>
              <Select.Content>
                <Select.Viewport>
                  {Object.values(SimilarTankMode).map((mode) => (
                    <Select.Item key={mode} value={mode}>
                      <Select.ItemIndicator>
                        <DotFilledIcon />
                      </Select.ItemIndicator>

                      <Select.ItemText>
                        {strings.tanks.similar.mode[mode]}
                      </Select.ItemText>
                    </Select.Item>
                  ))}
                </Select.Viewport>
              </Select.Content>
            </Select.Portal>
          </Select.Root>

          <Select.Root
            value={scope}
            onValueChange={(value) => setScope(value as SimilarTankScope)}
          >
            <Select.Trigger variant="ghost">
              <Select.Value>
                {literals(strings.tanks.similar.scope[scope], { tier })}
              </Select.Value>

              <Select.Icon>
                <CaretDownIcon />
              </Select.Icon>
            </Select.Trigger>

            <Select.Portal>
              <Select.Content>
                <Select.Viewport>
                  {Object.values(SimilarTankScope).map((scope) => (
                    <Select.Item key={scope} value={scope}>
                      <Select.ItemIndicator>
                        <DotFilledIcon />
                      </Select.ItemIndicator>

                      <Select.ItemText>
                        {literals(strings.tanks.similar.scope[scope], { tier })}
                      </Select.ItemText>
                    </Select.Item>
                  ))}
                </Select.Viewport>
              </Select.Content>
            </Select.Portal>
          </Select.Root>
        </div>
      </div>

      <div key={`${mode}-${scope}`} className={styles.cards}>
        <ScrollerCurtains />

        <IncrementalLoader
          initial={2 ** 4}
          intermediate={2 ** 3}
          rate={2 ** 3}
          data={data}
          Component={TankopediaSimilarTankCard}
        />
      </div>
    </section>
  );
}
