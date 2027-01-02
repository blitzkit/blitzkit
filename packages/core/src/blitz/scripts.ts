import { mapValues } from "lodash-es";
import type { BlitzEffectScript } from "../types/blitzEffectScript";
import type { BlitzScripts } from "../types/blitzScripts";
import type { ConsumablesCommon } from "../types/consumablesCommon";
import type { OptionalDevices } from "../types/optionalDevices";
import type { ProvisionsCommon } from "../types/provisionsCommon";

interface ScriptedItem {
  id: number;
  script?: BlitzEffectScript;
}

// Takes the consumables and provisions with their prototypes
export function createScripts(
  devices: OptionalDevices,
  consumables: ConsumablesCommon,
  provisions: ProvisionsCommon,
) {
  return {
    consumables: collectScripts(consumables),
    equipment: collectScripts(devices),
    provisions: collectScripts(provisions),
  } satisfies BlitzScripts;
}

function collectScripts(items: Record<string, ScriptedItem>) {
  const scripts: Record<number, BlitzEffectScript> = {};

  for (const { id, script } of Object.values(items)) {
    // Not an item, like nextAvailableId
    if (script === undefined) continue;

    let name = script["#text"];

    // A generic script that is named after the attribute it changes
    if (name === "StaticFactorDevice") name = script.attribute!;

    scripts[id] = normalizeSwitches({
      ...script,

      "#text": name,
    } as BlitzEffectScript);
  }

  return scripts;
}

// The XML parser keeps switches as text, but the script types declare them as
// booleans
function normalizeSwitches<Value>(value: Value): Value {
  if (typeof value === "string") {
    switch (value.toLowerCase()) {
      case "true":
        return true as Value;

      case "false":
        return false as Value;

      default:
        return value;
    }
  }

  if (Array.isArray(value)) {
    return value.map((child) => normalizeSwitches(child)) as Value;
  }

  if (typeof value === "object" && value !== null) {
    return mapValues(value, (child) => normalizeSwitches(child)) as Value;
  }

  return value;
}
