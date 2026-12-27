import { MAX_SKILL_LEVEL } from "@blitzkit/core";
import { useCallback } from "react";
import { api } from "../../api/dynamic";
import { withErrorWrapper } from "../../hocs/withErrorWrapper";
import { withLocale } from "../../hocs/withLocale";
import { useCharacteristic } from "../../hooks/useCharacteristic";
import { useDuelModule } from "../../hooks/useDuelModule";
import { Tankopedia } from "../../stores/tankopedia";
import { selectAllAugments, toggleAugment } from "../../tankopedia/augments";
import { getLoadoutDuel } from "../../tankopedia/getLoadoutDuel";
import {
  ModuleExtreme,
  selectAllModules,
} from "../../tankopedia/selectAllModules";
import { selectModule } from "../../tankopedia/selectModule";
import { DuelSide } from "../../types/duelSide";
import { LoadoutAugments } from "../LoadoutAugments";
import { LoadoutConsumables } from "../LoadoutConsumables";
import { LoadoutEquipment } from "../LoadoutEquipment";
import { LoadoutModules } from "../LoadoutModules";
import { LoadoutProvisions } from "../LoadoutProvisions";
import { LoadoutShells } from "../LoadoutShells";
import { LoadoutSkills } from "../LoadoutSkills";
import { ScrollerOrientation } from "../../hooks/useScrollerCurtains";
import { ScrollArea } from "../ScrollArea";
import styles from "./index.module.css";

const tanks = await api.tanks();

interface TankopediaLoadoutProps {
  id: number;
}

export const TankopediaLoadout = withErrorWrapper(
  withLocale<TankopediaLoadoutProps>(Content),
);

function getDuel() {
  return getLoadoutDuel(DuelSide.Protagonist);
}

// Each section only subscribes to what it shows, since rendering its buttons and
// their tooltips is slow. Tooltips read the rest of the loadout as they open
function Content({ id }: TankopediaLoadoutProps) {
  Tankopedia.useInitialization(() => tanks.tanks[id], import.meta.env.SSR);

  return (
    <div className={styles.loadout}>
      <ScrollArea scrollbars={ScrollerOrientation.Vertical}>
        <div className={styles.content}>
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
      </ScrollArea>
    </div>
  );
}

function Modules() {
  const tank = useDuelModule(DuelSide.Protagonist, "tank");
  const turret = useDuelModule(DuelSide.Protagonist, "turret");
  const gun = useDuelModule(DuelSide.Protagonist, "gun");
  const engine = useDuelModule(DuelSide.Protagonist, "engine");
  const track = useDuelModule(DuelSide.Protagonist, "track");

  function setAll(extreme: ModuleExtreme) {
    Tankopedia.mutate((draft) => {
      selectAllModules(draft.members[DuelSide.Protagonist], tank, extreme);
    });
  }

  return (
    <LoadoutModules
      mounted={{ tank, turret, gun, engine, track }}
      getDuel={getDuel}
      onSelect={(unlock) => {
        Tankopedia.mutate((draft) => {
          selectModule(draft.members[DuelSide.Protagonist], tank, unlock);
        });
      }}
      onStock={() => setAll(ModuleExtreme.Stock)}
      onMaximize={() => setAll(ModuleExtreme.Top)}
    />
  );
}

function Augments() {
  const { augment_progression: progression } = useDuelModule(
    DuelSide.Protagonist,
    "tank",
  );
  const selected = Tankopedia.use(
    (state) => state.members[DuelSide.Protagonist].augments,
  );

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
  const gun = useDuelModule(DuelSide.Protagonist, "gun");
  const shell = useDuelModule(DuelSide.Protagonist, "shell");

  return (
    <LoadoutShells
      gun={gun}
      selected={shell.id}
      onSelect={(id) => {
        Tankopedia.mutate((draft) => {
          draft.members[DuelSide.Protagonist].shell = id;
        });
      }}
    />
  );
}

function Equipment() {
  const tank = useDuelModule(DuelSide.Protagonist, "tank");
  const selected = Tankopedia.use(
    (state) => state.members[DuelSide.Protagonist].equipment,
  );

  return (
    <LoadoutEquipment
      tank={tank}
      selected={selected}
      getDuel={getDuel}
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
  const tank = useDuelModule(DuelSide.Protagonist, "tank");
  const gun = useDuelModule(DuelSide.Protagonist, "gun");
  const selected = Tankopedia.use(
    (state) => state.members[DuelSide.Protagonist].provisions,
  );

  return (
    <LoadoutProvisions
      tank={tank}
      gun={gun}
      selected={selected}
      getDuel={getDuel}
      onToggle={(id) => {
        Tankopedia.mutate((draft) => {
          const list = draft.members[DuelSide.Protagonist].provisions;
          const index = list.indexOf(id);

          if (index === -1) {
            if (list.length >= tank.max_provisions) return;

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

function Consumables() {
  const tank = useDuelModule(DuelSide.Protagonist, "tank");
  const gun = useDuelModule(DuelSide.Protagonist, "gun");
  const selected = Tankopedia.use(
    (state) => state.members[DuelSide.Protagonist].consumables,
  );
  const durationPercent = useCharacteristic(
    DuelSide.Protagonist,
    "consumables_duration",
  ) as number;
  const cooldownPercent = useCharacteristic(
    DuelSide.Protagonist,
    "consumables_cooldown",
  ) as number;

  return (
    <LoadoutConsumables
      tank={tank}
      gun={gun}
      selected={selected}
      durationPercent={durationPercent}
      cooldownPercent={cooldownPercent}
      getDuel={getDuel}
      onToggle={(id) => {
        Tankopedia.mutate((draft) => {
          const list = draft.members[DuelSide.Protagonist].consumables;
          const index = list.indexOf(id);

          if (index === -1) {
            if (list.length >= tank.max_consumables) return;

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
  const selected = Tankopedia.use((state) => state.environment.skills);

  return (
    <LoadoutSkills
      selected={selected}
      getDuel={getDuel}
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
