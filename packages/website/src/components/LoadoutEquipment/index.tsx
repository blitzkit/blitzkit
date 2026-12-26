import { alias } from "@blitzkit/core";
import type { EquipmentSlot, TankDefinition } from "@blitzkit/protos";
import { TrashIcon } from "@radix-ui/react-icons";
import { chunk } from "lodash-es";
import type { ReactNode } from "react";
import { api } from "../../api/dynamic";
import { EQUIPMENT_COLUMNS } from "../../config/equipment";
import { useEquipmentPreset } from "../../hooks/useEquipmentPreset";
import { useStrings } from "../../hooks/useStrings";
import { useUnwrapper } from "../../hooks/useUnwrapper";
import { compareEquipment } from "../../tankopedia/loadoutChanges";
import type { TankState } from "../../tankopedia/tankState";
import { DuelSide } from "../../types/duelSide";
import type { LoadoutDuel } from "../../types/loadoutDuel";
import { IconButton } from "../IconButton";
import { LazyImage } from "../LazyImage";
import { LoadoutItemDetails } from "../LoadoutItemDetails";
import { LoadoutSection } from "../LoadoutSection";
import { Tooltip } from "../Tooltip";
import styles from "./index.module.css";

const equipment = await api.equipment();

interface ContentProps {
  tank: TankDefinition;
  selected: TankState["equipment"];
  getDuel: () => LoadoutDuel;
  onToggle: (slotIndex: number, optionIndex: number) => void;
}

function Content({ tank, selected, getDuel, onToggle }: ContentProps) {
  const preset = useEquipmentPreset(tank.equipment_preset);

  return (
    <div className={styles.equipment}>
      {chunk(preset.slots, EQUIPMENT_COLUMNS).map((slots, rowIndex) => (
        <div key={rowIndex} className={styles.row}>
          {slots.map((slot, columnIndex) => (
            <Slot
              key={columnIndex}
              tank={tank}
              selected={selected}
              getDuel={getDuel}
              slot={slot}
              slotIndex={rowIndex * EQUIPMENT_COLUMNS + columnIndex}
              onToggle={onToggle}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

interface SlotProps extends ContentProps {
  slot: EquipmentSlot;
  slotIndex: number;
}

function Slot({
  tank,
  selected,
  getDuel,
  slot,
  slotIndex,
  onToggle,
}: SlotProps) {
  const unwrap = useUnwrapper();

  return (
    <div className={styles.slots}>
      <div className={styles.options}>
        {slot.options.map((id, optionIndex) => {
          const isSelected = selected[slotIndex] === optionIndex;
          const item = equipment.equipments[id];

          return (
            <Tooltip
              fixedWidth
              key={id}
              tooltip={
                <LoadoutItemDetails
                  item={item}
                  tank={tank}
                  getDuel={getDuel}
                  compare={({ members }) =>
                    compareEquipment(
                      members[DuelSide.Protagonist],
                      slotIndex,
                      optionIndex,
                    )
                  }
                />
              }
            >
              <IconButton
                size="major"
                color={isSelected ? undefined : "gray"}
                variant={isSelected ? "solid" : "soft"}
                highContrast={isSelected}
                radius="1"
                parentListChild="horizontal"
                onClick={() => onToggle(slotIndex, optionIndex)}
              >
                <LazyImage
                  alt={unwrap(item.name)}
                  src={alias("api", `icons/equipment/${id}.webp`)}
                />
              </IconButton>
            </Tooltip>
          );
        })}
      </div>
    </div>
  );
}

interface LoadoutEquipmentProps extends ContentProps {
  onClear: () => void;
  // Extra controls beside the clear button
  actions?: ReactNode;
}

export function LoadoutEquipment({
  tank,
  selected,
  getDuel,
  onToggle,
  onClear,
  actions,
}: LoadoutEquipmentProps) {
  const strings = useStrings();

  return (
    <LoadoutSection
      title={strings.tanks.loadout.equipment}
      actions={
        <>
          <IconButton
            color="red"
            variant="ghost"
            size="minor"
            onClick={onClear}
          >
            <TrashIcon />
          </IconButton>

          {actions}
        </>
      }
    >
      <Content
        tank={tank}
        selected={selected}
        getDuel={getDuel}
        onToggle={onToggle}
      />
    </LoadoutSection>
  );
}
