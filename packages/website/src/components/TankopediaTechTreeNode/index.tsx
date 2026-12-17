import { alias, ResourceType, romanize } from "@blitzkit/core";
import { literals } from "@blitzkit/i18n/src/literals";
import { api } from "../../api/dynamic";
import { awaitableAverageDefinitions } from "../../core/awaitables/averageDefinitions";
import { researchXp } from "../../core/blitzkit/researchXp";
import { useLocale } from "../../hooks/useLocale";
import { useStrings } from "../../hooks/useStrings";
import { useUnwrapper } from "../../hooks/useUnwrapper";
import { CurrencyAmount } from "../CurrencyAmount";
import { LinkI18nWrapper } from "../LinkI18nWrapper";
import { Text } from "../Text";
import styles from "./index.module.css";

interface TankopediaTechTreeNodeProps {
  id: number;
  nextIds?: number[];
  highlight?: boolean;
}

const [tanks, averageDefinitions] = await Promise.all([
  api.tanks(),
  awaitableAverageDefinitions,
]);

export function TankopediaTechTreeNode({
  id,
  nextIds,
  highlight = false,
}: TankopediaTechTreeNodeProps) {
  const locale = useLocale();
  const strings = useStrings();
  const unwrap = useUnwrapper();

  const tank = tanks.tanks[id];
  const name = unwrap(tank.name!);
  const xp = researchXp(tank);
  const averages = averageDefinitions.averages[id]?.mu;
  const nextXp =
    nextIds?.reduce((xp, id) => xp + researchXp(tanks.tanks[id]), 0) ?? 0;
  const games =
    averages === undefined || nextIds === undefined || nextIds.length === 0
      ? undefined
      : Math.round(nextXp / (averages.xp / averages.battles));

  return (
    <LinkI18nWrapper locale={locale} href={`/tanks/${tank.slug}`}>
      <div
        className={styles.node}
        data-highlight={highlight}
        style={{
          backgroundImage: highlight
            ? `url(${alias("api", `nations/${tank.nation}/flags/fade.webp`)})`
            : undefined,
        }}
      >
        <div className={styles.content}>
          <img
            className={styles.icon}
            src={alias("api", `tanks/${id}/icons/big.webp`)}
            alt={name}
          />

          <span className={styles.name}>
            <Text size="minor" lowContrast>
              {romanize(tank.tier)}
            </Text>
            <Text>{name}</Text>
          </span>

          <span className={styles.costs}>
            <CurrencyAmount
              size="minor"
              lowContrast
              compact
              currency={{ name: ResourceType.Xp, amount: xp }}
            />
            <CurrencyAmount
              size="minor"
              lowContrast
              compact
              currency={{
                name: ResourceType.Credits,
                amount: tank.price!.value,
              }}
            />
          </span>

          {games !== undefined && (
            <Text size="minor" lowContrast>
              {games === 1
                ? strings.tanks.tech_tree.battle
                : literals(strings.tanks.tech_tree.battles, { count: games })}
            </Text>
          )}
        </div>
      </div>
    </LinkI18nWrapper>
  );
}
