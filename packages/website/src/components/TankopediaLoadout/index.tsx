import { MAX_SKILL_LEVEL } from "@blitzkit/core";
import { useCallback } from "react";
import { api } from "../../api/dynamic";
import { withErrorWrapper } from "../../hocs/withErrorWrapper";
import { withLocale } from "../../hocs/withLocale";
import { useDuelModules } from "../../hooks/useDuelModules";
import { useLoadoutDuel } from "../../hooks/useLoadoutDuel";
import { Tankopedia } from "../../stores/tankopedia";
import { selectAllAugments, toggleAugment } from "../../tankopedia/augments";
import {
  ModuleExtreme,
  selectAllModules,
} from "../../tankopedia/selectAllModules";
import { selectModule } from "../../tankopedia/selectModule";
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

  return (
    <div className={styles.loadout}>
      <ScrollerCurtains orientation={ScrollerOrientation.Vertical} />
      <Modules />
      <Augments />
      <Shells />
      <Equipment />
      <Provisions />
      <Consumables />
      <CrewSkills />
      {/* TODO: add statuses */}
      {/* <Status /> */}
    </div>
  );
}

function Modules() {
  const protagonist = useDuelModules("protagonist");
  const duel = useLoadoutDuel("protagonist");
  const selected = Tankopedia.use((state) => state.protagonist);

  function setAll(extreme: ModuleExtreme) {
    Tankopedia.mutate((draft) => {
      selectAllModules(draft.protagonist, protagonist.tank, extreme);
    });
  }

  return (
    <LoadoutModules
      tank={protagonist.tank}
      duel={duel}
      selected={selected}
      onSelect={(unlock) => {
        Tankopedia.mutate((draft) => {
          selectModule(draft.protagonist, protagonist.tank, unlock);
        });
      }}
      onStock={() => setAll(ModuleExtreme.Stock)}
      onMaximize={() => setAll(ModuleExtreme.Top)}
    />
  );
}

function Augments() {
  const protagonist = useDuelModules("protagonist");
  const selected = Tankopedia.use((state) => state.protagonist.augments);
  const progression = protagonist.tank.augment_progression;

  const handleToggle = useCallback(
    (id: number) => {
      if (progression === undefined) return;

      Tankopedia.mutate((draft) => {
        toggleAugment(draft.protagonist, progression, id);
      });
    },
    [progression],
  );

  const setAll = useCallback(
    (extreme: ModuleExtreme) => {
      if (progression === undefined) return;

      Tankopedia.mutate((draft) => {
        selectAllAugments(draft.protagonist, progression, extreme);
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
  const protagonist = useDuelModules("protagonist");

  return (
    <LoadoutShells
      gun={protagonist.gun}
      selected={protagonist.shell.id}
      onSelect={(id) => {
        Tankopedia.mutate((draft) => {
          draft.protagonist.shell = id;
        });
      }}
    />
  );
}

function Equipment() {
  const protagonist = useDuelModules("protagonist");
  const duel = useLoadoutDuel("protagonist");
  const selected = Tankopedia.use((state) => state.protagonist.equipment);

  return (
    <LoadoutEquipment
      tank={protagonist.tank}
      duel={duel}
      selected={selected}
      onToggle={(slotIndex, optionIndex) => {
        Tankopedia.mutate((draft) => {
          const current = draft.protagonist.equipment;

          if (current[slotIndex] === optionIndex) delete current[slotIndex];
          else current[slotIndex] = optionIndex;
        });
      }}
      onClear={() => {
        Tankopedia.mutate((draft) => {
          draft.protagonist.equipment = {};
        });
      }}
    />
  );
}

function Provisions() {
  const protagonist = useDuelModules("protagonist");
  const duel = useLoadoutDuel("protagonist");
  const selected = Tankopedia.use((state) => state.protagonist.provisions);

  return (
    <LoadoutProvisions
      tank={protagonist.tank}
      duel={duel}
      gun={protagonist.gun}
      selected={selected}
      onToggle={(id) => {
        Tankopedia.mutate((draft) => {
          const list = draft.protagonist.provisions;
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
          draft.protagonist.provisions = [];
        });
      }}
    />
  );
}

function Consumables() {
  const protagonist = useDuelModules("protagonist");
  const duel = useLoadoutDuel("protagonist");
  const selected = Tankopedia.use((state) => state.protagonist.consumables);

  return (
    <LoadoutConsumables
      tank={protagonist.tank}
      duel={duel}
      gun={protagonist.gun}
      selected={selected}
      onToggle={(id) => {
        Tankopedia.mutate((draft) => {
          const list = draft.protagonist.consumables;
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
          draft.protagonist.consumables = [];
        });
      }}
    />
  );
}

function CrewSkills() {
  const selected = Tankopedia.use((state) => state.environment.skills);

  return (
    <LoadoutSkills
      selected={selected}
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
//   const status = Tankopedia.use((state) => state.protagonist.status);
//
//   return (
//     <LoadoutStatus
//       status={status}
//       onToggle={(key) => {
//         Tankopedia.mutate((draft) => {
//           draft.protagonist.status[key] = !draft.protagonist.status[key];
//         });
//       }}
//       onClear={() => {
//         Tankopedia.mutate((draft) => {
//           for (const key in draft.protagonist.status) {
//             draft.protagonist.status[key as keyof typeof status] = false;
//           }
//         });
//       }}
//     />
//   );
// }
