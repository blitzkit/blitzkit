import { MAX_SKILL_LEVEL } from "@blitzkit/core";
import { useCallback } from "react";
import { api } from "../../api/dynamic";
import { withErrorWrapper } from "../../hocs/withErrorWrapper";
import { withLocale } from "../../hocs/withLocale";
import { useCharacteristics } from "../../hooks/useCharacteristics";
import { useDuelModules } from "../../hooks/useDuelModules";
import { useLoadoutDuel } from "../../hooks/useLoadoutDuel";
import { Tankopedia } from "../../stores/tankopedia";
import { selectAllAugments, toggleAugment } from "../../tankopedia/augments";
import {
  ModuleExtreme,
  selectAllModules,
} from "../../tankopedia/selectAllModules";
import { selectModule } from "../../tankopedia/selectModule";
import type { ComputedCharacteristics } from "../../types/characteristics";
import { DuelSide } from "../../types/duelSide";
import { LoadoutAugments } from "../LoadoutAugments";
import { LoadoutConsumables } from "../LoadoutConsumables";
import { LoadoutEquipment } from "../LoadoutEquipment";
import { LoadoutModules } from "../LoadoutModules";
import { LoadoutProvisions } from "../LoadoutProvisions";
import { LoadoutShells } from "../LoadoutShells";
import { LoadoutSkills } from "../LoadoutSkills";
import { ScrollerOrientation } from "../Scroller";
import { ScrollerCurtains } from "../ScrollerCurtains";
import styles from "./index.module.css";

const tanks = await api.tanks();

interface TankopediaLoadoutProps {
  id: number;
}

export const TankopediaLoadout = withErrorWrapper(
  withLocale<TankopediaLoadoutProps>(Content),
);

function Content({ id }: TankopediaLoadoutProps) {
  Tankopedia.useInitialization(() => tanks.tanks[id], import.meta.env.SSR);

  const characteristics = useCharacteristics(DuelSide.Protagonist);

  return (
    <div className={styles.loadout}>
      <ScrollerCurtains orientation={ScrollerOrientation.Vertical} />
      <Modules />
      <Augments />
      <Shells />
      <Equipment />
      <Provisions />
      <Consumables characteristics={characteristics} />
      <CrewSkills />
      {/* TODO: add statuses */}
      {/* <Status /> */}
    </div>
  );
}

function Modules() {
  const protagonist = useDuelModules(DuelSide.Protagonist);
  const duel = useLoadoutDuel(DuelSide.Protagonist);

  function setAll(extreme: ModuleExtreme) {
    Tankopedia.mutate((draft) => {
      selectAllModules(
        draft.members[DuelSide.Protagonist],
        protagonist.tank,
        extreme,
      );
    });
  }

  return (
    <LoadoutModules
      duel={duel}
      onSelect={(unlock) => {
        Tankopedia.mutate((draft) => {
          selectModule(
            draft.members[DuelSide.Protagonist],
            protagonist.tank,
            unlock,
          );
        });
      }}
      onStock={() => setAll(ModuleExtreme.Stock)}
      onMaximize={() => setAll(ModuleExtreme.Top)}
    />
  );
}

function Augments() {
  const protagonist = useDuelModules(DuelSide.Protagonist);
  const selected = Tankopedia.use(
    (state) => state.members[DuelSide.Protagonist].augments,
  );
  const progression = protagonist.tank.augment_progression;

  const handleToggle = useCallback(
    (id: number) => {
      if (progression === undefined) return;

      Tankopedia.mutate((draft) => {
        toggleAugment(draft.members[DuelSide.Protagonist], progression, id);
      });
    },
    [progression],
  );

  const setAll = useCallback(
    (extreme: ModuleExtreme) => {
      if (progression === undefined) return;

      Tankopedia.mutate((draft) => {
        selectAllAugments(
          draft.members[DuelSide.Protagonist],
          progression,
          extreme,
        );
      });
    },
    [progression],
  );

  const handleStock = useCallback(() => setAll(ModuleExtreme.Stock), [setAll]);

  const handleMaximize = useCallback(() => setAll(ModuleExtreme.Top), [setAll]);

  if (progression === undefined) return null;

  return (
    <LoadoutAugments
      progression={progression}
      selected={selected}
      onToggle={handleToggle}
      onStock={handleStock}
      onMaximize={handleMaximize}
    />
  );
}

function Shells() {
  const protagonist = useDuelModules(DuelSide.Protagonist);

  return (
    <LoadoutShells
      gun={protagonist.gun}
      selected={protagonist.shell.id}
      onSelect={(id) => {
        Tankopedia.mutate((draft) => {
          draft.members[DuelSide.Protagonist].shell = id;
        });
      }}
    />
  );
}

function Equipment() {
  const duel = useLoadoutDuel(DuelSide.Protagonist);

  return (
    <LoadoutEquipment
      duel={duel}
      onToggle={(slotIndex, optionIndex) => {
        Tankopedia.mutate((draft) => {
          const current = draft.members[DuelSide.Protagonist].equipment;

          if (current[slotIndex] === optionIndex) delete current[slotIndex];
          else current[slotIndex] = optionIndex;
        });
      }}
      onClear={() => {
        Tankopedia.mutate((draft) => {
          draft.members[DuelSide.Protagonist].equipment = {};
        });
      }}
    />
  );
}

function Provisions() {
  const protagonist = useDuelModules(DuelSide.Protagonist);
  const duel = useLoadoutDuel(DuelSide.Protagonist);

  return (
    <LoadoutProvisions
      duel={duel}
      onToggle={(id) => {
        Tankopedia.mutate((draft) => {
          const list = draft.members[DuelSide.Protagonist].provisions;
          const index = list.indexOf(id);

          if (index === -1) {
            if (list.length >= protagonist.tank.max_provisions) return;

            list.push(id);
          } else {
            list.splice(index, 1);
          }
        });
      }}
      onClear={() => {
        Tankopedia.mutate((draft) => {
          draft.members[DuelSide.Protagonist].provisions = [];
        });
      }}
    />
  );
}

interface ConsumablesProps {
  characteristics: ComputedCharacteristics;
}

function Consumables({ characteristics }: ConsumablesProps) {
  const protagonist = useDuelModules(DuelSide.Protagonist);
  const duel = useLoadoutDuel(DuelSide.Protagonist);

  return (
    <LoadoutConsumables
      duel={duel}
      characteristics={characteristics}
      onToggle={(id) => {
        Tankopedia.mutate((draft) => {
          const list = draft.members[DuelSide.Protagonist].consumables;
          const index = list.indexOf(id);

          if (index === -1) {
            if (list.length >= protagonist.tank.max_consumables) return;

            list.push(id);
          } else {
            list.splice(index, 1);
          }
        });
      }}
      onClear={() => {
        Tankopedia.mutate((draft) => {
          draft.members[DuelSide.Protagonist].consumables = [];
        });
      }}
    />
  );
}

function CrewSkills() {
  const duel = useLoadoutDuel(DuelSide.Protagonist);

  return (
    <LoadoutSkills
      selected={duel.environment.skills}
      duel={duel}
      onChange={(skill, level) => {
        Tankopedia.mutate((draft) => {
          draft.environment.skills[skill] = level;
        });
      }}
      onClear={() => {
        Tankopedia.mutate((draft) => {
          for (const skill in draft.environment.skills) {
            draft.environment.skills[skill] = 0;
          }
        });
      }}
      onMaximize={() => {
        Tankopedia.mutate((draft) => {
          for (const skill in draft.environment.skills) {
            draft.environment.skills[skill] = MAX_SKILL_LEVEL;
          }
        });
      }}
    />
  );
}

// function Status() {
//   const status = Tankopedia.use((state) => state.members[DuelSide.Protagonist].status);
//
//   return (
//     <LoadoutStatus
//       status={status}
//       onToggle={(key) => {
//         Tankopedia.mutate((draft) => {
//           draft.members[DuelSide.Protagonist].status[key] = !draft.members[DuelSide.Protagonist].status[key];
//         });
//       }}
//       onClear={() => {
//         Tankopedia.mutate((draft) => {
//           for (const key in draft.members[DuelSide.Protagonist].status) {
//             draft.members[DuelSide.Protagonist].status[key as keyof typeof status] = false;
//           }
//         });
//       }}
//     />
//   );
// }
