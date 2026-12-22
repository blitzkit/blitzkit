import { literals } from "@blitzkit/i18n/src/literals";
import {
  AugmentAttributeName,
  type AugmentAttribute,
  type AugmentNode,
} from "@blitzkit/protos";
import { ArrowRightIcon } from "@radix-ui/react-icons";
import { useCallback, useMemo } from "react";
import {
  AUGMENT_ATTRIBUTES,
  AUGMENT_CHARACTERISTICS,
  AUGMENT_EFFECT_MAX_DECIMALS,
  AUGMENT_SHELL_ATTRIBUTES,
} from "../../config/augments";
import {
  CHARACTERISTIC_RENDER_CONFIGS,
  CHARACTERISTICS_GROUPS,
} from "../../config/characteristicsGroups";
import { useCharacteristicRenderer } from "../../hooks/useCharacteristicRenderer";
import { computeCharacteristics } from "../../hooks/useCharacteristics";
import { useDuelModules } from "../../hooks/useDuelModules";
import { useStrings } from "../../hooks/useStrings";
import { useUnwrapper } from "../../hooks/useUnwrapper";
import { Tankopedia } from "../../stores/tankopedia";
import {
  armorFactor,
  augmentAttributes,
  compareAugment,
  moduleHealthFactor,
  shellSlot,
} from "../../tankopedia/augments";
import type { TankState } from "../../tankopedia/tankState";
import type {
  CharacteristicRenderConfig,
  CharacteristicReturnType,
  ComputedCharacteristics,
} from "../../types/characteristics";
import styles from "./index.module.css";

interface EffectProps {
  group: string;
  label: string;
  before?: string;
  after: string;
}

function Effect({ group, label, before, after }: EffectProps) {
  const strings = useStrings();
  const titles = strings.tanks.characteristics.titles as Record<string, string>;

  return (
    <div className={styles.effect}>
      <span className={styles.label}>
        {titles[group]} · {label}
      </span>

      <span className={styles.change}>
        {before !== undefined && (
          <>
            {before}
            <ArrowRightIcon />
          </>
        )}
        <span className={styles.after}>{after}</span>
      </span>
    </div>
  );
}

interface CharacteristicEffectProps {
  config: CharacteristicRenderConfig;
  before: CharacteristicReturnType;
  after: CharacteristicReturnType;
}

function decimalsFor({ config, before, after }: CharacteristicEffectProps) {
  if (typeof before !== "number" || typeof after !== "number") return;

  let decimals = config.decimals ?? 0;

  if (before === after) return decimals;

  while (
    decimals < AUGMENT_EFFECT_MAX_DECIMALS &&
    before.toFixed(decimals) === after.toFixed(decimals)
  ) {
    decimals++;
  }

  return decimals;
}

function CharacteristicEffect(props: CharacteristicEffectProps) {
  const { config, before, after } = props;
  const strings = useStrings();
  const items = strings.tanks.characteristics.items as Record<string, string>;
  const group = CHARACTERISTICS_GROUPS.find(({ order }) =>
    order.includes(config),
  )!;

  // Without units it comes out as plain text, which takes the tooltip's color
  const renderCharacteristic = useCharacteristicRenderer(false);
  const decimals = decimalsFor(props);

  const render = useCallback(
    (value: CharacteristicReturnType) => {
      const rendered = `${renderCharacteristic(value, { ...config, decimals })}`;

      return config.units === undefined
        ? rendered
        : literals(strings.units[config.units], { value: rendered });
    },
    [renderCharacteristic, config, decimals, strings],
  );

  return (
    <Effect
      group={group.name}
      label={items[config.name]}
      before={render(before)}
      after={render(after)}
    />
  );
}

interface FactorEffectProps {
  label: string;
  before: number;
  after: number;
}

function FactorEffect({ label, before, after }: FactorEffectProps) {
  const strings = useStrings();
  const render = useCallback(
    (factor: number) =>
      literals(strings.units.percentage, { value: Math.round(100 * factor) }),
    [strings],
  );

  return (
    <Effect
      group="survivability"
      label={label}
      before={render(before)}
      after={render(after)}
    />
  );
}

interface InspectedLoadout {
  attributes: Map<AugmentAttributeName, number[]>;
  characteristics: ComputedCharacteristics;
}

interface AttributeEffectProps {
  attribute: AugmentAttribute;
  before: InspectedLoadout;
  after: InspectedLoadout;
}

function AttributeEffect({
  attribute: { name, value, title },
  before,
  after,
}: AttributeEffectProps) {
  const strings = useStrings();
  const unwrap = useUnwrapper();
  const { gun, shell } = useDuelModules("protagonist");
  const shellAttributes = AUGMENT_SHELL_ATTRIBUTES.find((slots) =>
    slots.includes(name),
  );

  // Only the selected shell, same as the rest of the page
  if (
    shellAttributes !== undefined &&
    shellAttributes[shellSlot(gun, shell)] !== name
  ) {
    return null;
  }

  if (AUGMENT_CHARACTERISTICS.has(name)) {
    const characteristic = AUGMENT_CHARACTERISTICS.get(name)!;

    if (!before.characteristics.has(characteristic)) {
      throw new Error(
        `${AugmentAttributeName[name]} changes ${characteristic}, which isn't computed`,
      );
    }

    return (
      <CharacteristicEffect
        config={CHARACTERISTIC_RENDER_CONFIGS.get(characteristic)!}
        before={before.characteristics.get(characteristic)!}
        after={after.characteristics.get(characteristic)!}
      />
    );
  }

  switch (name) {
    // Every module gets the same factor, so the engine's stands in for all
    case AUGMENT_ATTRIBUTES.AUGMENT_ATTRIBUTE_NAME_MODULES_ENGINE_MAX_HEALTH: {
      return (
        <FactorEffect
          label={unwrap(title!)}
          before={moduleHealthFactor(before.attributes)}
          after={moduleHealthFactor(after.attributes)}
        />
      );
    }

    case AUGMENT_ATTRIBUTES.AUGMENT_ATTRIBUTE_NAME_MODULES_AMMOBAY_MAX_HEALTH_FACTOR:
    case AUGMENT_ATTRIBUTES.AUGMENT_ATTRIBUTE_NAME_MODULES_FUEL_TANK_HEALTH_FACTOR:
    case AUGMENT_ATTRIBUTES.AUGMENT_ATTRIBUTE_NAME_MODULES_GUN_MAX_HEALTH_FACTOR:
    case AUGMENT_ATTRIBUTES.AUGMENT_ATTRIBUTE_NAME_MODULES_SURVEYING_DEVICE_MAX_HEALTH_FACTOR:
    case AUGMENT_ATTRIBUTES.AUGMENT_ATTRIBUTE_NAME_MODULES_TRACK_MAX_HEALTH_FACTOR:
    case AUGMENT_ATTRIBUTES.AUGMENT_ATTRIBUTE_NAME_MODULES_TURRET_ROTATOR_MAX_HEALTH_FACTOR: {
      return null;
    }

    case AUGMENT_ATTRIBUTES.AUGMENT_ATTRIBUTE_NAME_ARMOR_HOMOGENIZATION_FACTOR_BONUS: {
      return (
        <FactorEffect
          label={unwrap(title!)}
          before={armorFactor(before.attributes)}
          after={armorFactor(after.attributes)}
        />
      );
    }

    // The client only has the change, not what it applies to
    case AUGMENT_ATTRIBUTES.AUGMENT_ATTRIBUTE_NAME_EXTERNAL_AMMO_MODULE_GUN_IN_CLIP_RELOAD_TIME: {
      return (
        <Effect
          group="external_ammo_module"
          label={strings.tanks.characteristics.items.intra_clip}
          after={literals(strings.units.s, { value: value.toFixed(1) })}
        />
      );
    }

    default: {
      throw new Error(
        `Unknown augment attribute: ${AugmentAttributeName[name]}`,
      );
    }
  }
}

interface LoadoutAugmentsEffectsProps {
  node: AugmentNode;
}

// What installing a node changes, everything else staying as it is
export function LoadoutAugmentsEffects({ node }: LoadoutAugmentsEffectsProps) {
  const { tank } = useDuelModules("protagonist");
  const protagonist = Tankopedia.use((state) => state.protagonist);
  const antagonist = Tankopedia.use((state) => state.antagonist);
  const environment = Tankopedia.use((state) => state.environment);

  const { before, after } = useMemo(() => {
    const states = compareAugment(
      protagonist,
      tank.augment_progression!,
      node.id,
    );

    const inspect = (state: TankState) =>
      ({
        attributes: augmentAttributes(tank, state),
        characteristics: computeCharacteristics(
          { protagonist: state, antagonist },
          environment,
        ),
      }) satisfies InspectedLoadout;

    return { before: inspect(states.before), after: inspect(states.after) };
  }, [protagonist, antagonist, environment, tank, node]);

  return (
    <div className={styles.effects}>
      {node.attributes.map((attribute) => (
        <AttributeEffect
          key={attribute.name}
          attribute={attribute}
          before={before}
          after={after}
        />
      ))}
    </div>
  );
}
