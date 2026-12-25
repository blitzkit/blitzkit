import { alias } from "@blitzkit/core";
import type { GunDefinition, TankDefinition } from "@blitzkit/protos";
import { TrashIcon } from "@radix-ui/react-icons";
import { useMemo } from "react";
import { api } from "../../api/dynamic";
import { useStrings } from "../../hooks/useStrings";
import { useTankCompatibility } from "../../hooks/useTankCompatibility";
import { compareItem } from "../../tankopedia/loadoutChanges";
import { DuelSide } from "../../types/duelSide";
import type { LoadoutDuel } from "../../types/loadoutDuel";
import { IconButton } from "../IconButton";
import { LazyImage } from "../LazyImage";
import { LoadoutItemDetails } from "../LoadoutItemDetails";
import { LoadoutSection } from "../LoadoutSection";
import { Tooltip } from "../Tooltip";
import styles from "./index.module.css";

const provisions = await api.provisions();

interface ContentProps {
  tank: TankDefinition;
  gun: GunDefinition;
  selected: number[];
  getDuel: () => LoadoutDuel;
  onToggle: (id: number) => void;
  // Sizes to its content instead of filling the parent
  implicitWidth?: boolean;
}

function Content({
  tank,
  gun,
  selected,
  getDuel,
  onToggle,
  implicitWidth,
}: ContentProps) {
  const isCompatible = useTankCompatibility(tank, gun);

  const available = useMemo(
    () =>
      Object.values(provisions.provisions).filter(
        (provision) =>
          !provision.game_mode_exclusive &&
          isCompatible(provision.include, provision.exclude),
      ),
    [isCompatible],
  );

  return (
    <div className={styles.provisions} data-implicit-width={implicitWidth}>
      {available.map((provision) => {
        const isSelected = selected.includes(provision.id);
        const disabled = !isSelected && selected.length >= tank.max_provisions;

        return (
          <Tooltip
            fixedWidth
            key={provision.id}
            tooltip={
              <LoadoutItemDetails
                item={provision}
                tank={tank}
                getDuel={getDuel}
                compare={({ members }) =>
                  compareItem(
                    members[DuelSide.Protagonist],
                    "provisions",
                    provision.id,
                  )
                }
              />
            }
          >
            <IconButton
              size="major"
              radius="1"
              variant={isSelected ? "solid" : "soft"}
              highContrast={isSelected}
              color={isSelected ? undefined : "gray"}
              disabled={disabled}
              onClick={() => onToggle(provision.id)}
            >
              <LazyImage
                src={alias("api", `icons/provisions/${provision.id}.webp`)}
              />
            </IconButton>
          </Tooltip>
        );
      })}
    </div>
  );
}

interface LoadoutProvisionsProps extends ContentProps {
  onClear: () => void;
}

export function LoadoutProvisions({
  onClear,
  ...props
}: LoadoutProvisionsProps) {
  const strings = useStrings();

  return (
    <LoadoutSection
      title={strings.tanks.loadout.provisions}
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
