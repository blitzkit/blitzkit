import { ReloadIcon } from "@radix-ui/react-icons";
import { useCallback, type MouseEvent } from "react";
import { getCharacteristics } from "../../hooks/useCharacteristics";
import { Tankopedia } from "../../stores/tankopedia";
import {
  getPlateThickness,
  setPlateThickness,
} from "../../tankopedia/plateThickness";
import { resolveTankModels } from "../../tankopedia/resolveTankModels";
import { DuelSide } from "../../types/duelSide";
import { IconButton } from "../IconButton";
import { NumberField } from "../NumberField";
import styles from "./index.module.css";

export interface ArmorPlateEditorProps {
  name: string;
  thickness: number;
}

export function ArmorPlateEditor({ name, thickness }: ArmorPlateEditorProps) {
  const handleCancel = useCallback(() => {
    Tankopedia.mutate((draft) => {
      draft.highlightArmor = undefined;
    });
  }, []);

  const handleCommit = useCallback(
    (value: number) => {
      const coefficient = getCharacteristics(DuelSide.Protagonist).get(
        "_armor_thickness_coefficient",
      ) as number;

      Tankopedia.mutate((draft) => {
        const models = resolveTankModels(draft.members[DuelSide.Protagonist]);

        draft.highlightArmor = undefined;
        // the field shows the plate with the loadout's bonuses on it
        setPlateThickness(models, name, value / coefficient);
      });
    },
    [name],
  );

  // keeps the field focused so its blur doesn't commit and close the popup first
  const keepFocus = useCallback((event: MouseEvent) => {
    event.preventDefault();
  }, []);

  const handleReset = useCallback(() => {
    Tankopedia.mutate((draft) => {
      const models = resolveTankModels(draft.members[DuelSide.Protagonist]);
      const initialModels = resolveTankModels({
        ...draft.members[DuelSide.Protagonist],

        model: Tankopedia.initial.members[DuelSide.Protagonist].model,
      });
      const initial = getPlateThickness(initialModels, name);

      draft.highlightArmor = undefined;
      setPlateThickness(models, name, initial);
    });
  }, [name]);

  return (
    <div className={styles.editor}>
      <NumberField
        className={styles.input}
        variant="ghost"
        align="right"
        inputMode="numeric"
        autoFocus="always"
        value={thickness}
        decimals={0}
        min={0}
        onCommit={handleCommit}
        onCancel={handleCancel}
        onClick={(event) => event.stopPropagation()}
      />

      <IconButton
        color="red"
        variant="solid"
        size="minor"
        evenPadding
        onMouseDown={keepFocus}
        onClick={handleReset}
      >
        <ReloadIcon />
      </IconButton>
    </div>
  );
}
