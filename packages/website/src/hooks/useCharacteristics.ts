import {
  createDefaultEnvironment,
  degressiveStat,
  progressiveStat,
  type TankEnvironment,
} from "@blitzkit/core";
import type { BlitzEffectScript } from "@blitzkit/core/src/types/blitzEffectScript";
import {
  AbilitySource,
  CrewType,
  type GunDefinition,
  type ShellDefinition,
  type TankDefinition,
} from "@blitzkit/protos";
import { memoizeOne } from "memoize-one";
import { api } from "../api/dynamic";
import { CHARACTERISTICS } from "../config/characteristics";
import { DUEL_OPPONENTS } from "../config/duelOpponents";
import { DEFAULT_EQUALIZER } from "../config/equalizer";
import { Tankopedia } from "../stores/tankopedia";
import {
  augmentAttributes,
  augmentValues,
  shellSlot,
} from "../tankopedia/augments";
import { createTankState } from "../tankopedia/createTankState";
import { resolveTankModules } from "../tankopedia/resolveTankModules";
import type { TankState } from "../tankopedia/tankState";
import type {
  CharacteristicContext,
  CharacteristicName,
  ComputedCharacteristics,
} from "../types/characteristics";
import type { DuelMembers } from "../types/duelMembers";
import { DuelSide } from "../types/duelSide";

const tanks = await api.tanks();
const scripts = await api.scripts();
const equipment = await api.equipment();
const skills = await api.skills();

interface DuelState {
  members: DuelMembers;
  environment: TankEnvironment;
  customShell?: ShellDefinition;
}

export function computeCharacteristics(
  members: DuelMembers,
  environment: TankEnvironment,
  customShell?: ShellDefinition,
) {
  const computed: ComputedCharacteristics = new Map();
  const state = members[DuelSide.Protagonist];

  const tank = tanks.tanks[state.tank];
  const engine = tank.engines.find((engine) => engine.id === state.engine)!;
  const track = tank.tracks.find((track) => track.id === state.track)!;
  const turret = tank.turrets.find((turret) => turret.id === state.turret)!;
  const gun = turret.guns.find((gun) => gun.id === state.gun)!;
  let shell = gun.shells.find((shell) => shell.id === state.shell)!;

  if (customShell !== undefined) shell = customShell;

  const scriptsMap: Record<DuelSide, Map<string, BlitzEffectScript[]>> = {
    [DuelSide.Protagonist]: new Map(),
    [DuelSide.Antagonist]: new Map(),
  };
  const scriptGunMap: Record<DuelSide, Map<string, GunDefinition>> = {
    [DuelSide.Protagonist]: new Map(),
    [DuelSide.Antagonist]: new Map(),
  };

  function addScript(side: DuelSide, name: string, script: BlitzEffectScript) {
    if (!scriptsMap[side].has(name)) {
      scriptsMap[side].set(name, []);
    }

    scriptsMap[side].get(name)!.push(script);
  }

  for (const side of [DuelSide.Protagonist, DuelSide.Antagonist]) {
    const sideState = members[side];
    const sideTank = tanks.tanks[sideState.tank];
    const sideEquipmentPreset = equipment.presets[sideTank.equipment_preset];

    for (const id of sideState.consumables) {
      if (!(id in scripts.consumables)) continue;

      const script = scripts.consumables[id];

      addScript(side, script["#text"], script);
    }

    for (const id of sideState.provisions) {
      if (!(id in scripts.provisions)) continue;

      const script = scripts.provisions[id];

      addScript(side, script["#text"], script);
    }

    // A tank's vehicle abilities are hidden provisions or consumables, which
    // count like any other script
    for (const ability of sideTank.vehicle_abilities) {
      const script =
        scripts[
          ability.source === AbilitySource.ABILITY_SOURCE_PROVISION
            ? "provisions"
            : "consumables"
        ][ability.id];

      if (script === undefined) continue;

      addScript(side, script["#text"], script);

      if (ability.gun !== undefined) {
        scriptGunMap[side].set(script["#text"], ability.gun);
      }
    }

    for (const index in sideState.equipment) {
      const choice = sideState.equipment[index];
      const id = sideEquipmentPreset.slots[index].options[choice];

      if (!(id in scripts.equipment)) continue;

      const script = scripts.equipment[id];

      addScript(side, script["#text"], script);
    }
  }

  let provisionCrewBonus = 0;
  script(DuelSide.Protagonist, "Stimulator", (effect) => {
    provisionCrewBonus += (effect.bonusValues?.crewLevelIncrease ?? 0) / 100;
  });

  script(DuelSide.Protagonist, "StaticAdditiveDevice", (effect) => {
    if (effect.attribute !== "miscAttrs/crewLevelIncrease") return;

    provisionCrewBonus += (effect.bonusValues?.value ?? 0) / 100;
  });

  const commanderMastery = 1 + provisionCrewBonus;
  const crewMastery = {
    commander: commanderMastery,
    loader:
      commanderMastery *
      (tank.crew.some(({ type }) => type === CrewType.CREW_TYPE_LOADER)
        ? 1.1
        : 1.05),
    gunner:
      commanderMastery *
      (tank.crew.some(({ type }) => type === CrewType.CREW_TYPE_GUNNER)
        ? 1.1
        : 1.05),
    driver:
      commanderMastery *
      (tank.crew.some(({ type }) => type === CrewType.CREW_TYPE_DRIVER)
        ? 1.1
        : 1.05),
  };

  function progressive(role: keyof typeof crewMastery) {
    return progressiveStat(crewMastery[role]);
  }
  function degressive(role: keyof typeof crewMastery) {
    return degressiveStat(crewMastery[role]);
  }

  function characteristic(name: CharacteristicName) {
    if (!computed.has(name)) {
      throw new Error(`Characteristic ${name} not computed yet`);
    }

    return computed.get(name)!;
  }

  // console.log(scriptsMap);

  // The gun is the script's placeholder gun when it is a vehicle ability with one
  function script(
    side: DuelSide,
    name: string,
    callback: (effect: BlitzEffectScript, gun?: GunDefinition) => void,
  ) {
    if (!scriptsMap[side].has(name)) return;

    const scripts = scriptsMap[side].get(name)!;
    const gun = scriptGunMap[side].get(name);

    for (const script of scripts) {
      callback(script, gun);
    }
  }

  function hasScript(name: string) {
    return scriptsMap[DuelSide.Protagonist].has(name);
  }

  const augments = augmentAttributes(tank, state);

  function augment(name: string, callback: (value: number) => void) {
    for (const value of augmentValues(augments, name)) callback(value);
  }

  function shellAugment(name: string, callback: (value: number) => void) {
    if (customShell !== undefined) return;

    augment(`${name}_SLOT_${shellSlot(gun, shell)}`, callback);
  }

  const context = {
    state,
    environment,

    equalizer: tank.equalizer ?? DEFAULT_EQUALIZER,

    progressive,
    degressive,

    tank,
    engine,
    track,
    turret,
    gun,
    shell,

    characteristic,
    script,
    hasScript,
    augment,
    shellAugment,
  } satisfies CharacteristicContext;

  for (const name in CHARACTERISTICS) {
    const characteristic = CHARACTERISTICS[name as CharacteristicName];
    let shouldRender = true;

    if ("should_render" in characteristic) {
      shouldRender = characteristic.should_render(context);
    }

    if (!shouldRender) continue;
    if (!("compute" in characteristic)) continue;

    const value = characteristic.compute(context);

    computed.set(name as CharacteristicName, value);
  }

  return computed;
}

function computeSideCharacteristics(
  protagonist: TankState,
  antagonist: TankState,
  environment: TankEnvironment,
  customShell?: ShellDefinition,
) {
  return computeCharacteristics(
    {
      [DuelSide.Protagonist]: protagonist,
      [DuelSide.Antagonist]: antagonist,
    },
    environment,
    customShell,
  );
}

// Shared by every component, so a side is computed once per change no matter
// how many of them read it
const sideCharacteristics = new Map(
  Object.values(DuelSide)
    .filter((side) => typeof side === "number")
    .map((side) => [side, memoizeOne(computeSideCharacteristics)] as const),
);

export function selectCharacteristics(state: DuelState, side: DuelSide) {
  const { members, environment, customShell } = state;
  const compute = sideCharacteristics.get(side)!;

  return compute(
    members[side],
    members[DUEL_OPPONENTS[side]],
    environment,
    // Only the antagonist fires the custom shell
    side === DuelSide.Antagonist ? customShell : undefined,
  );
}

export function useCharacteristics(side: DuelSide) {
  return Tankopedia.use((state) => selectCharacteristics(state, side));
}

export function getCharacteristics(side: DuelSide) {
  return selectCharacteristics(Tankopedia.state, side);
}

// The stock loadout's characteristics with the shell in the given slot, or null
// when its gun has no shell there
export function computeDefaultCharacteristics(
  tank: TankDefinition,
  shellSlot = 0,
) {
  const state = createTankState(tank);
  const { gun } = resolveTankModules(state);

  if (shellSlot >= gun.shells.length) return null;

  state.shell = gun.shells[shellSlot].id;

  return computeCharacteristics(
    { [DuelSide.Protagonist]: state, [DuelSide.Antagonist]: state },
    createDefaultEnvironment(skills),
  );
}
