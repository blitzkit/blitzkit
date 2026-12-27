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
import { Select } from "../Select";
import { TankCard } from "../TankCard";
import { TankopediaMetaTanks } from "../TankopediaMetaTanks";
import styles from "./index.module.css";

interface TankopediaSimilarTankListProps {
  id: number;
  count: number;
}

const tanks = await api.tanks();

export const TankopediaSimilarTankList = withErrorWrapper(
  withLocale<TankopediaSimilarTankListProps>(Content),
);

function Content({ id, count }: TankopediaSimilarTankListProps) {
  const strings = useStrings();
  const tank = tanks.tanks[id];
  const tier = romanize(tank.tier);
  const [mode, setMode] = useState(SimilarTankMode.Similar);
  const [scope, setScope] = useState(SimilarTankScope.AllTiers);

  const similarTanks = useMemo(() => {
    const ranked = rankedTanks(tank, scope);
    const ordered =
      mode === SimilarTankMode.Dissimilar ? ranked.toReversed() : ranked;

    return ordered.slice(0, count);
  }, [tank, scope, mode, count]);

  // Select.Value gets its label as children so it renders before hydration
  const controls = (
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
  );

  return (
    <TankopediaMetaTanks title={strings.tanks.similar.title} action={controls}>
      {similarTanks.map(({ id, similarity }) => (
        <TankCard
          key={id}
          tank={tanks.tanks[id]}
          discriminator={literals(strings.tanks.similar.similarity, {
            percentage: Math.round(similarity * 100),
          })}
        />
      ))}
    </TankopediaMetaTanks>
  );
}
