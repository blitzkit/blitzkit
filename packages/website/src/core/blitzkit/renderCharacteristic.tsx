import type { Strings } from "@blitzkit/i18n";
import { literalsArray } from "@blitzkit/i18n/src/literals";
import { Fragment, type ReactNode } from "react";
import type { Vector2Tuple } from "three";
import { Text } from "../../components/Text";
import { CHARACTERISTICS } from "../../config/characteristics";
import {
  CharacteristicType,
  type CharacteristicRenderConfig,
  type CharacteristicReturnType,
} from "../../types/characteristics";

export function renderCharacteristic(
  characteristic: CharacteristicReturnType,
  config: CharacteristicRenderConfig,
  locale: string,
  strings: Strings,
  units = true,
) {
  if (characteristic === null) return null;

  const unit = units ? config.units : undefined;

  if (config.render) return config.render({ output: characteristic, strings });

  function renderNumber(
    value: number,
    units: CharacteristicRenderConfig["units"],
  ) {
    if (!Number.isFinite(value)) return `${value < 0 ? "-" : ""}∞`;

    let rendered: ReactNode = value;

    if (config.decimals !== undefined) {
      rendered *= 10 ** config.decimals;
      rendered = Math.round(rendered);
      rendered /= 10 ** config.decimals;
    }

    if (config.localize) {
      rendered = rendered.toLocaleString(locale);
    } else {
      rendered = rendered.toFixed(config.decimals);
    }

    if (units !== undefined) {
      rendered = literalsArray(strings.units[units], {
        value: <Text>{rendered}</Text>,
      });
    }

    return rendered;
  }

  switch (CHARACTERISTICS[config.name].type) {
    case CharacteristicType.Enum: {
      return characteristic as string;
    }

    case CharacteristicType.Number: {
      return renderNumber(characteristic as number, unit);
    }

    case CharacteristicType.Interval: {
      const [low, high] = characteristic as Vector2Tuple;
      const rendered = literalsArray(strings.units.interval, {
        min: renderNumber(low, undefined),
        max: renderNumber(high, undefined),
      });

      if (unit === undefined) return rendered;

      return literalsArray(strings.units[unit], {
        value: <Text>{rendered}</Text>,
      });
    }

    case CharacteristicType.NumberList: {
      const values = (characteristic as number[]).map((value, index) => (
        <Fragment key={index}>
          {index > 0 && ", "}
          {renderNumber(value, undefined)}
        </Fragment>
      ));

      if (unit === undefined) return values;

      return (
        <>
          {literalsArray(strings.units[unit], {
            value: <Text>{values}</Text>,
          })}
        </>
      );
    }
  }
}
