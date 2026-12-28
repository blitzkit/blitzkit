import { literals } from "@blitzkit/i18n/src/literals";
import { EyeClosedIcon, EyeOpenIcon, ReloadIcon } from "@radix-ui/react-icons";
import { useCallback, type ReactNode } from "react";
import { DYNAMIC_ARMOR_ID } from "../../config/duelConsumables";
import {
  PRIMARY_ARMOR_COLORS,
  SPACED_ARMOR_COLORS,
} from "../../config/tankArmor";
import { armorGradient } from "../../core/blitzkit/armorGradient";
import { useAbsoluteSandboxTab } from "../../hooks/useAbsoluteSandboxTab";
import { useStrings } from "../../hooks/useStrings";
import { Tankopedia } from "../../stores/tankopedia";
import { TankopediaSandboxTab } from "../../stores/tankopediaPersistent/constants";
import { DuelSide } from "../../types/duelSide";
import { TankArmorLayer, type ThicknessRange } from "../../types/tankArmor";
import { Button } from "../Button";
import { Checkbox } from "../Checkbox";
import { SandboxEdge, SandboxEdgeSide } from "../SandboxEdge";
import { TankopediaConsumableButton } from "../TankopediaConsumableButton";
import { Text } from "../Text";
import styles from "./index.module.css";

const PRIMARY_GRADIENT = armorGradient(PRIMARY_ARMOR_COLORS);
const SPACED_GRADIENT = armorGradient(SPACED_ARMOR_COLORS);

interface LayerToggleProps {
  layer: TankArmorLayer;
  label: ReactNode;
  /** Thickness labels for the top and bottom of the scale */
  range?: [ReactNode, ReactNode];
  swatch: string;
}

function LayerToggle({ layer, label, range, swatch }: LayerToggleProps) {
  const visible = Tankopedia.use((state) => state.armorLayers[layer]);
  const handleClick = useCallback(() => {
    Tankopedia.mutate((draft) => {
      draft.armorLayers[layer] = !draft.armorLayers[layer];
      draft.highlightArmor = undefined;
    });
  }, [layer]);

  return (
    <button
      className={styles.toggle}
      data-visible={visible}
      data-scaled={range !== undefined}
      onClick={handleClick}
    >
      <div className={styles.labels}>
        {range && (
          <Text size="minor" lowContrast>
            {range[0]}
          </Text>
        )}

        <Text size="minor">{label}</Text>

        {range && (
          <Text size="minor" lowContrast>
            {range[1]}
          </Text>
        )}
      </div>

      <div className={styles.swatch} style={{ background: swatch }}>
        {visible ? <EyeOpenIcon /> : <EyeClosedIcon />}
      </div>
    </button>
  );
}

export interface ThicknessesProps {
  thicknessRange: ThicknessRange;
}

export function Thicknesses({ thicknessRange }: ThicknessesProps) {
  const strings = useStrings();
  const isStaticArmorTab = useAbsoluteSandboxTab(
    TankopediaSandboxTab.StaticArmor,
  );
  const showControls = Tankopedia.use((state) => state.showControls);
  const editStatic = Tankopedia.use((state) => state.editStatic);
  const { element } = strings.tanks.shot_card;
  const mm = useCallback(
    (value: number) =>
      literals(strings.common.units.mm, { value: value.toFixed(0) }),
    [strings],
  );
  const toggleEditStatic = useCallback((checked: boolean) => {
    Tankopedia.mutate((draft) => {
      draft.editStatic = checked;
      draft.highlightArmor = undefined;
    });
  }, []);
  const resetEdits = useCallback(() => {
    Tankopedia.mutate((draft) => {
      draft.highlightArmor = undefined;
      draft.members[DuelSide.Protagonist].model =
        Tankopedia.initial.members[DuelSide.Protagonist].model;
    });
  }, []);

  return (
    <SandboxEdge
      className={styles.thicknesses}
      side={SandboxEdgeSide.Right}
      visible={showControls && isStaticArmorTab}
    >
      <LayerToggle
        layer={TankArmorLayer.Primary}
        label={element.primary}
        range={[mm(thicknessRange.value * 1.5), mm(0)]}
        swatch={PRIMARY_GRADIENT}
      />

      <LayerToggle
        layer={TankArmorLayer.Spaced}
        label={element.spaced}
        range={[mm(thicknessRange.value), mm(0)]}
        swatch={SPACED_GRADIENT}
      />

      <LayerToggle
        layer={TankArmorLayer.Module}
        label={strings.tanks.tabs.modules}
        swatch="var(--gray-11)"
      />

      <div className={styles.edit}>
        <Checkbox checked={editStatic} onCheckedChange={toggleEditStatic}>
          {strings.tanks.static_armor.edit}
        </Checkbox>

        <Button color="red" variant="ghost" size="minor" onClick={resetEdits}>
          <ReloadIcon />
          {strings.tanks.static_armor.reset}
        </Button>
      </div>

      <TankopediaConsumableButton
        className={styles.consumable}
        side={DuelSide.Protagonist}
        id={DYNAMIC_ARMOR_ID}
      />
    </SandboxEdge>
  );
}
