import { alias } from "@blitzkit/core";
import { literals } from "@blitzkit/i18n/src/literals";
import type { GunDefinition, TankDefinition } from "@blitzkit/protos";
import { ClockIcon, ResetIcon, TrashIcon } from "@radix-ui/react-icons";
import { round } from "lodash-es";
import { api } from "../../api/dynamic";
import { useStrings } from "../../hooks/useStrings";
import { useTankCompatibility } from "../../hooks/useTankCompatibility";
import { compareItem } from "../../tankopedia/loadoutChanges";
import { DuelSide } from "../../types/duelSide";
import type { LoadoutDuel } from "../../types/loadoutDuel";
import { Button } from "../Button";
import { IconButton } from "../IconButton";
import { LazyImage } from "../LazyImage";
import { LoadoutItemDetails } from "../LoadoutItemDetails";
import { LoadoutSection } from "../LoadoutSection";
import { Tooltip } from "../Tooltip";
import styles from "./index.module.css";

const [consumables, scripts] = await Promise.all([
  api.consumables(),
  api.scripts(),
]);

const sortedConsumables = Object.values(consumables.consumables).sort(
  (a, b) => b.category - a.category,
);

interface ContentProps {
  tank: TankDefinition;
  gun: GunDefinition;
  selected: number[];
  // The consumables_duration and consumables_cooldown characteristics
  durationPercent: number;
  cooldownPercent: number;
  getDuel: () => LoadoutDuel;
  onToggle: (id: number) => void;
}

function Content({
  tank,
  gun,
  selected,
  durationPercent,
  cooldownPercent,
  getDuel,
  onToggle,
}: ContentProps) {
  const strings = useStrings();
  const isCompatible = useTankCompatibility(tank, gun);
  const durationFactor = durationPercent / 100;
  const cooldownFactor = cooldownPercent / 100;

  return (
    <div className={styles.consumables}>
      {sortedConsumables.map((consumable) => {
        if (
          consumable.game_mode_exclusive ||
          !isCompatible(consumable.include, consumable.exclude)
        ) {
          return null;
        }

        const isSelected = selected.includes(consumable.id);
        const disabled = !isSelected && selected.length >= tank.max_consumables;
        const { duration = 0, cooldown = 0 } =
          scripts.consumables[consumable.id] ?? {};

        return (
          <div key={consumable.id} className={styles.wrapper}>
            <Tooltip
              fixedWidth
              tooltip={
                <LoadoutItemDetails
                  item={consumable}
                  tank={tank}
                  getDuel={getDuel}
                  compare={({ members }) =>
                    compareItem(
                      members[DuelSide.Protagonist],
                      "consumables",
                      consumable.id,
                    )
                  }
                />
              }
            >
              <Button
                radius="1"
                variant={isSelected ? "solid" : "soft"}
                highContrast={isSelected}
                color={isSelected ? undefined : "gray"}
                className={styles.consumable}
                disabled={disabled}
                onClick={() => onToggle(consumable.id)}
              >
                <LazyImage
                  src={alias("api", `icons/consumables/${consumable.id}.webp`)}
                />
                <div className={styles.info}>
                  {duration > 0 && (
                    <div className={styles.entry}>
                      <ClockIcon />
                      {literals(strings.units.s, {
                        value: round(duration * durationFactor, 1),
                      })}
                    </div>
                  )}

                  {cooldown > 0 && (
                    <div className={styles.entry}>
                      <ResetIcon />
                      {literals(strings.units.s, {
                        value: round(cooldown * cooldownFactor, 1),
                      })}
                    </div>
                  )}
                </div>
              </Button>
            </Tooltip>
          </div>
        );
      })}
    </div>
  );
}

interface LoadoutConsumablesProps extends ContentProps {
  onClear: () => void;
}

export function LoadoutConsumables({
  onClear,
  ...props
}: LoadoutConsumablesProps) {
  const strings = useStrings();

  return (
    <LoadoutSection
      title={strings.tanks.loadout.consumables}
      actions={
        <IconButton color="red" variant="ghost" size="minor" onClick={onClear}>
          <TrashIcon />
        </IconButton>
      }
    >
      <Content {...props} />
    </LoadoutSection>
  );
}
