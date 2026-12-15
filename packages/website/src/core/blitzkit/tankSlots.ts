import { parseHierarchies, type SC2 } from "@blitzkit/core";
import type { Vector3Tuple, Vector4Tuple } from "three";

export interface TankSlot {
  // the tank node the slot hangs off
  target: string;
  position: Vector3Tuple;
  rotation: Vector4Tuple;
  scale: Vector3Tuple;
}

// where customization parts attach to a model, by slot name
export function tankSlots(sc2: SC2) {
  const slots = new Map<string, TankSlot>();

  parseHierarchies(sc2["#hierarchy"], null, (hierarchy, components) => {
    for (const component of components) {
      switch (component["comp.typename"]) {
        case "NewSlotComponent": {
          for (const slot of Object.values(component.slots)) {
            slots.set(slot.name, {
              target: hierarchy.name,
              position: slot.transform.position,
              rotation: slot.transform.rotation,
              scale: slot.transform.scale,
            });
          }

          continue;
        }

        case "SlotComponent": {
          const position = component["sc.attachmentTranslation"];
          const rotation = component["sc.attachmentRotation"];
          const scale = component["sc.attachmentScale"];

          slots.set(component["sc.slotName"], {
            target: hierarchy.name,
            position: position as Vector3Tuple,
            rotation: rotation as Vector4Tuple,
            scale: scale as Vector3Tuple,
          });

          continue;
        }
      }
    }

    return null;
  });

  return slots;
}
