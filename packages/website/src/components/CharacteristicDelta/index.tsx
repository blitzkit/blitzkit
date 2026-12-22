import { CaretDownIcon, CaretUpIcon } from "@radix-ui/react-icons";
import { useCharacteristicRenderer } from "../../hooks/useCharacteristicRenderer";
import {
  CharacteristicRanking,
  type CharacteristicRenderConfig,
} from "../../types/characteristics";
import type { ColorWithBW } from "../../ui/color";
import { Text } from "../Text";
import styles from "./index.module.css";

interface CharacteristicDeltaProps {
  config: CharacteristicRenderConfig;
  delta: number;
}

export function CharacteristicDelta({
  config,
  delta,
}: CharacteristicDeltaProps) {
  const renderCharacteristic = useCharacteristicRenderer(false);
  let color: ColorWithBW;

  switch (config.ranking) {
    case undefined:
    case CharacteristicRanking.HigherIsBetter: {
      color = delta > 0 ? "green" : "red";
      break;
    }

    case CharacteristicRanking.LowerIsBetter: {
      color = delta < 0 ? "green" : "red";
      break;
    }

    case CharacteristicRanking.None: {
      color = "gray";
      break;
    }
  }

  return (
    <Text className={styles.delta} color={color}>
      {renderCharacteristic(Math.abs(delta), config)}
      {delta > 0 ? <CaretUpIcon /> : <CaretDownIcon />}
    </Text>
  );
}
