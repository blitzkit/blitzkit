import { alias, gunTypeOrder, romanize, treeTypeOrder } from "@blitzkit/core";
import { tankClassOrder } from "@blitzkit/core/src/config/tankClassOrder";
import { literals } from "@blitzkit/i18n";
import locales from "@blitzkit/i18n/locales.json";
import { ShellType, TankType } from "@blitzkit/protos";
import {
  DotFilledIcon,
  LockClosedIcon,
  LockOpen2Icon,
  TrashIcon,
} from "@radix-ui/react-icons";
import { Fragment, useCallback } from "react";
import { api } from "../../api/dynamic";
import { awaitableTiers } from "../../core/awaitables/tiers";
import { withErrorWrapper } from "../../hocs/withErrorWrapper";
import { withLocale } from "../../hocs/withLocale";
import { useStrings } from "../../hooks/useStrings";
import { useUnwrapper } from "../../hooks/useUnwrapper";
import { App } from "../../stores/app";
import { TankFilters } from "../../stores/tankFilters";
import { Button } from "../Button";
import { ClassIcon } from "../ClassIcon";
import { DropdownMenu } from "../DropdownMenu";
import { FilterBar } from "../FilterBar";
import { FilterMenu } from "../FilterMenu";
import { FilterMenuOption } from "../FilterMenuOption";
import { GameplayRoleIcon } from "../GameplayRoleIcon";
import { GunTypeIcon } from "../GunTypeIcon";
import { LazyImage } from "../LazyImage";
import { MissingShellIcon } from "../MissingShellIcon";
import { ResearchedIcon } from "../ResearchedIcon";
import { ScienceIcon } from "../ScienceIcon";
import { ScienceOffIcon } from "../ScienceOffIcon";
import { Tooltip } from "../Tooltip";
import styles from "./index.module.css";

const gameDefinitions = await api.game();
const consumableDefinitions = await api.consumables();
const provisionDefinitions = await api.provisions();
const tankDefinitions = await api.tanks();

const gameModeRoleSets: Record<string, Set<number>> = {};

for (const tankIdString in tankDefinitions.tanks) {
  const gameMode = tankDefinitions.tanks[tankIdString];

  for (const gameModeId in gameMode.roles) {
    const role = gameMode.roles[gameModeId];

    if (gameModeId in gameModeRoleSets) {
      gameModeRoleSets[gameModeId].add(role);
    } else {
      gameModeRoleSets[gameModeId] = new Set([role]);
    }
  }
}

const gameModeRoles: {
  gameModeId: string;
  consumables: number[];
  provisions: number[];
}[] = [];

const allGameModeConsumables = new Set<number>();
const allGameModeProvisions = new Set<number>();

for (const gameModeIdString in gameModeRoleSets) {
  const roles = gameModeRoleSets[gameModeIdString];
  const consumables = new Set<number>();
  const provisions = new Set<number>();

  for (const roleId of roles) {
    const role = gameDefinitions.roles[roleId];

    outerLoop: for (const id of role.consumables) {
      const name =
        consumableDefinitions.consumables[id].name!.locales[locales.default];

      for (const otherConsumable of consumables.values()) {
        const otherName =
          consumableDefinitions.consumables[otherConsumable].name!.locales[
            locales.default
          ];

        if (name === otherName) continue outerLoop;
      }

      consumables.add(id);
      allGameModeConsumables.add(id);
    }

    outerLoop: for (const id of role.provisions) {
      const name =
        provisionDefinitions.provisions[id].name!.locales[locales.default];

      for (const otherProvision of provisions.values()) {
        const otherName =
          provisionDefinitions.provisions[otherProvision].name!.locales[
            locales.default
          ];

        if (name === otherName) continue outerLoop;
      }

      provisions.add(id);
      allGameModeProvisions.add(id);
    }
  }

  gameModeRoles.push({
    gameModeId: gameModeIdString,
    consumables: Array.from(consumables.values()),
    provisions: Array.from(provisions.values()),
  });
}

const consumablesArray = Object.values(consumableDefinitions.consumables)
  .filter(
    (consumable) =>
      !consumable.game_mode_exclusive &&
      consumable.name!.locales[locales.default],
  )
  .sort((a, b) => b.category - a.category)
  .map((consumable) => consumable.id);
const provisionsArray = Array.from(
  Object.values(provisionDefinitions.provisions)
    .filter(
      (provision) =>
        !provision.game_mode_exclusive &&
        provision.name!.locales[locales.default],
    )
    .reduce((uniqueMap, consumable) => {
      if (!uniqueMap.has(consumable.name!.locales[locales.default])) {
        uniqueMap.set(consumable.name!.locales[locales.default], consumable.id);
      }

      return uniqueMap;
    }, new Map<string, number>())
    .values(),
);
const shellTypeIcons: Record<ShellType, string> = {
  [ShellType.SHELL_TYPE_AP]: "ap",
  [ShellType.SHELL_TYPE_APCR]: "ap_cr",
  [ShellType.SHELL_TYPE_HE]: "he",
  [ShellType.SHELL_TYPE_HEAT]: "hc",
};

const TANK_TYPE_COLORS: Record<TankType, string> = {
  [TankType.TANK_TYPE_RESEARCHABLE]: "gray",
  [TankType.TANK_TYPE_PREMIUM]: "amber",
  [TankType.TANK_TYPE_COLLECTOR]: "blue",
};

const gameplayRolesArray = gameDefinitions.gameplay_roles.map(
  (role) => role.id,
);

const MAX_ICONS = 4;

const TIERS = await awaitableTiers;

export const TankSearchFilters = withErrorWrapper(withLocale(Content));

function Content() {
  const reset = useCallback(() => {
    TankFilters.set(TankFilters.initial);
  }, []);

  return (
    <FilterBar onReset={reset}>
      <TiersFilter />
      <ClassFilter />
      {gameplayRolesArray.length > 0 && <GameplayRoleFilter />}
      <TypeFilter />
      <NationsFilter />

      <OwnershipFilter />
      <TestFilter />

      <GunTypeFilter />
      <ShellFilter />

      <ConsumablesFilter />
      <ProvisionsFilter />
      <GameModeAbilitiesFilter />
    </FilterBar>
  );
}

function TiersFilter() {
  const strings = useStrings();
  const tiersRaw = TankFilters.use((state) => state.tiers);
  const tiers = tiersRaw.length === 0 ? TIERS : tiersRaw;

  const toggle = useCallback((tier: number) => {
    TankFilters.mutate((draft) => {
      draft.tiers = draft.tiers.includes(tier)
        ? draft.tiers.filter((other) => other !== tier)
        : [...draft.tiers, tier].sort((a, b) => b - a);
    });
  }, []);

  const clear = useCallback(() => {
    TankFilters.mutate((draft) => {
      draft.tiers = [];
    });
  }, []);

  const trigger = tiers
    .slice(0, MAX_ICONS)
    .map((tier) => romanize(tier))
    .join(" ");

  return (
    <FilterMenu trigger={trigger} count={tiersRaw.length} onClear={clear}>
      {TIERS.map((tier) => (
        <FilterMenuOption
          key={tier}
          checked={tiersRaw.includes(tier)}
          value={tier}
          onToggle={toggle}
        >
          {literals(strings.website.common.tank_search.tier, {
            tier: romanize(tier),
          })}
        </FilterMenuOption>
      ))}
    </FilterMenu>
  );
}

function NationsFilter() {
  const rawNations = TankFilters.use((state) => state.nations);
  const nations =
    rawNations.length === 0 ? gameDefinitions.nations : rawNations;
  const strings = useStrings();

  const toggle = useCallback((nation: string) => {
    TankFilters.mutate((draft) => {
      draft.nations = draft.nations.includes(nation)
        ? draft.nations.filter((other) => other !== nation)
        : [...draft.nations, nation];
    });
  }, []);

  const clear = useCallback(() => {
    TankFilters.mutate((draft) => {
      draft.nations = [];
    });
  }, []);

  const trigger = nations.map((nation) => (
    <LazyImage
      className={styles.icon}
      key={nation}
      src={alias("api", `nations/${nation}/flags/circle.webp`)}
    />
  ));

  return (
    <FilterMenu trigger={trigger} count={rawNations.length} onClear={clear}>
      {gameDefinitions.nations.map((nation) => (
        <FilterMenuOption
          key={nation}
          className={styles.nation}
          checked={rawNations.includes(nation)}
          value={nation}
          onToggle={toggle}
        >
          <div
            className={styles.flag}
            style={{
              backgroundImage: `url(${alias(
                "api",
                `nations/${nation}/flags/scratched.webp`,
              )})`,
            }}
          />

          {
            strings.common.nations[
              nation as keyof typeof strings.common.nations
            ]
          }
        </FilterMenuOption>
      ))}
    </FilterMenu>
  );
}

function ClassFilter() {
  const strings = useStrings();
  const rawClasses = TankFilters.use((state) => state.classes);
  const classes = rawClasses.length === 0 ? tankClassOrder : rawClasses;

  const toggle = useCallback((tankClass: TankFilters["classes"][number]) => {
    TankFilters.mutate((draft) => {
      draft.classes = draft.classes.includes(tankClass)
        ? draft.classes.filter((other) => other !== tankClass)
        : [...draft.classes, tankClass];
    });
  }, []);

  const clear = useCallback(() => {
    TankFilters.mutate((draft) => {
      draft.classes = [];
    });
  }, []);

  const trigger = classes.map((tankClass) => (
    <ClassIcon key={tankClass} class={tankClass} className={styles.icon} />
  ));

  return (
    <FilterMenu trigger={trigger} count={rawClasses.length} onClear={clear}>
      {tankClassOrder.map((tankClass) => (
        <FilterMenuOption
          key={tankClass}
          checked={rawClasses.includes(tankClass)}
          value={tankClass}
          onToggle={toggle}
        >
          {strings.common.tank_class_medium[tankClass]}

          <ClassIcon class={tankClass} />
        </FilterMenuOption>
      ))}
    </FilterMenu>
  );
}

function GameplayRoleFilter() {
  const unwrap = useUnwrapper();
  const rawRoles = TankFilters.use((state) => state.gameplayRoles);
  const roles = rawRoles.length === 0 ? gameplayRolesArray : rawRoles;

  const toggle = useCallback((role: number) => {
    TankFilters.mutate((draft) => {
      draft.gameplayRoles = draft.gameplayRoles.includes(role)
        ? draft.gameplayRoles.filter((other) => other !== role)
        : [...draft.gameplayRoles, role];
    });
  }, []);

  const clear = useCallback(() => {
    TankFilters.mutate((draft) => {
      draft.gameplayRoles = [];
    });
  }, []);

  const trigger = roles
    .slice(0, MAX_ICONS)
    .map((role) => (
      <GameplayRoleIcon
        key={role}
        gameplayRole={role}
        data-no-overlap
        className={styles.icon}
      />
    ));

  return (
    <FilterMenu trigger={trigger} count={rawRoles.length} onClear={clear}>
      {gameDefinitions.gameplay_roles.map((role) => (
        <FilterMenuOption
          key={role.id}
          checked={rawRoles.includes(role.id)}
          value={role.id}
          onToggle={toggle}
        >
          {unwrap(role.name!)}

          <GameplayRoleIcon gameplayRole={role.id} />
        </FilterMenuOption>
      ))}
    </FilterMenu>
  );
}

function GunTypeFilter() {
  const rawGunTypes = TankFilters.use((state) => state.gunType);
  const gunTypes = rawGunTypes.length === 0 ? gunTypeOrder : rawGunTypes;
  const strings = useStrings();

  const toggle = useCallback((gunType: TankFilters["gunType"][number]) => {
    TankFilters.mutate((draft) => {
      draft.gunType = draft.gunType.includes(gunType)
        ? draft.gunType.filter((other) => other !== gunType)
        : [...draft.gunType, gunType];
    });
  }, []);

  const clear = useCallback(() => {
    TankFilters.mutate((draft) => {
      draft.gunType = [];
    });
  }, []);

  const trigger = gunTypes.map((gunType) => (
    <GunTypeIcon
      key={gunType}
      type={gunType}
      data-no-overlap
      className={styles.icon}
    />
  ));

  return (
    <FilterMenu trigger={trigger} count={rawGunTypes.length} onClear={clear}>
      {gunTypeOrder.map((gunType) => (
        <FilterMenuOption
          key={gunType}
          checked={rawGunTypes.includes(gunType)}
          value={gunType}
          onToggle={toggle}
        >
          {strings.common.gun_types[gunType]}

          <GunTypeIcon type={gunType} />
        </FilterMenuOption>
      ))}
    </FilterMenu>
  );
}

function TypeFilter() {
  const strings = useStrings();
  const rawTypes = TankFilters.use((state) => state.types);
  const types = rawTypes.length === 0 ? treeTypeOrder : rawTypes;

  const toggle = useCallback((tankType: TankType) => {
    TankFilters.mutate((draft) => {
      draft.types = draft.types.includes(tankType)
        ? draft.types.filter((other) => other !== tankType)
        : [...draft.types, tankType];
    });
  }, []);

  const clear = useCallback(() => {
    TankFilters.mutate((draft) => {
      draft.types = [];
    });
  }, []);

  const trigger = types.map((tankType) => (
    <ResearchedIcon
      style={{
        color: `var(--${TANK_TYPE_COLORS[tankType]}-${
          tankType === TankType.TANK_TYPE_RESEARCHABLE ? "12" : "11"
        })`,
      }}
      data-no-overlap
      className={styles.icon}
      key={tankType}
    />
  ));

  return (
    <FilterMenu trigger={trigger} count={rawTypes.length} onClear={clear}>
      {treeTypeOrder.map((tankType) => (
        <FilterMenuOption
          key={tankType}
          checked={rawTypes.includes(tankType)}
          value={tankType}
          onToggle={toggle}
        >
          {strings.common.tree_type[tankType]}

          <ResearchedIcon
            style={{
              color: `var(--${TANK_TYPE_COLORS[tankType]}-${
                tankType === TankType.TANK_TYPE_RESEARCHABLE ? "12" : "11"
              })`,
            }}
          />
        </FilterMenuOption>
      ))}
    </FilterMenu>
  );
}

function ShellFilter() {
  return (
    <div className={styles.grouped}>
      <IndividualShellFilter index={0} />
      <IndividualShellFilter index={1} premium />
      <IndividualShellFilter index={2} />
    </div>
  );
}

function IndividualShellFilter({
  index,
  premium,
}: {
  index: number;
  premium?: boolean;
}) {
  const strings = useStrings();
  const shells = TankFilters.use((state) => state.shells);

  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild>
        <Button listChild="horizontal" variant="soft" color="gray" evenPadding>
          {shells[index] === null && (
            <MissingShellIcon width="1em" height="1em" />
          )}

          {shells[index] !== null && (
            <LazyImage
              src={alias(
                "api",
                `icons/shells/${shellTypeIcons[shells[index]]}${
                  premium ? "_premium" : ""
                }.webp`,
              )}
            />
          )}
        </Button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content>
          <DropdownMenu.RadioGroup value={`${shells[index]}`}>
            {Object.values(ShellType).map((shellType) => {
              if (typeof shellType === "string") return null;

              const selected = shells[index] === shellType;

              return (
                <DropdownMenu.RadioItem
                  key={shellType}
                  value={`${shellType}`}
                  onClick={(event) => {
                    event.preventDefault();

                    const mutated = [...shells] as TankFilters["shells"];

                    mutated[index] = selected ? null : shellType;

                    TankFilters.mutate((draft) => {
                      draft.shells = mutated;
                    });
                  }}
                  color={selected ? undefined : "gray"}
                >
                  <DropdownMenu.ItemIndicator>
                    <DotFilledIcon />
                  </DropdownMenu.ItemIndicator>

                  {
                    strings.common.shells[
                      shellTypeIcons[
                        shellType
                      ] as keyof typeof strings.common.shells
                    ]
                  }

                  <LazyImage
                    src={alias(
                      "api",
                      `icons/shells/${shellTypeIcons[shellType]}${
                        premium ? "_premium" : ""
                      }.webp`,
                    )}
                  />
                </DropdownMenu.RadioItem>
              );
            })}

            <DropdownMenu.Separator />

            <DropdownMenu.Item
              data-accent="red"
              onClick={(event) => {
                event.preventDefault();

                const mutated = [...shells] as TankFilters["shells"];

                mutated[index] = null;

                TankFilters.mutate((draft) => {
                  draft.shells = mutated;
                });
              }}
            >
              {strings.website.common.tank_search.clear}

              <TrashIcon />
            </DropdownMenu.Item>
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

function OwnershipFilter() {
  const wargaming = App.useDeferred(
    (state) => state.logins.wargaming,
    undefined,
  );
  const strings = useStrings();

  return wargaming ? (
    <OwnershipFilterInternal />
  ) : (
    <Tooltip tooltip={strings.website.common.tank_search.login}>
      <OwnershipFilterInternal />
    </Tooltip>
  );
}

function OwnershipFilterInternal() {
  const wargaming = App.useDeferred(
    (state) => state.logins.wargaming,
    undefined,
  );
  const showOwned = TankFilters.use((state) => state.showOwned);
  const showUnowned = TankFilters.use((state) => state.showUnowned);

  return (
    <div className={styles.grouped}>
      <Button
        evenPadding
        listChild="horizontal"
        disabled={!wargaming}
        variant={showOwned ? "solid" : "soft"}
        color={showOwned ? undefined : "gray"}
        highContrast={showOwned}
        onClick={() => {
          TankFilters.mutate((draft) => {
            draft.showOwned = !draft.showOwned;
            if (draft.showOwned) draft.showUnowned = false;
          });
        }}
      >
        <LockOpen2Icon />
      </Button>

      <Button
        evenPadding
        listChild="horizontal"
        disabled={!wargaming}
        variant={showUnowned ? "solid" : "soft"}
        color={showUnowned ? undefined : "gray"}
        highContrast={showUnowned}
        onClick={() => {
          TankFilters.mutate((draft) => {
            draft.showUnowned = !draft.showUnowned;
            if (draft.showUnowned) draft.showOwned = false;
          });
        }}
      >
        <LockClosedIcon />
      </Button>
    </div>
  );
}

function TestFilter() {
  const showTesting = TankFilters.use((state) => state.showTesting);
  const showNonTesting = TankFilters.use((state) => state.showNonTesting);

  return (
    <div className={styles.grouped}>
      <Button
        evenPadding
        variant={showNonTesting ? "solid" : "soft"}
        color={showNonTesting ? undefined : "gray"}
        highContrast={showNonTesting}
        listChild="horizontal"
        onClick={() => {
          TankFilters.mutate((draft) => {
            draft.showNonTesting = !draft.showNonTesting;
            if (draft.showNonTesting) draft.showTesting = false;
          });
        }}
      >
        <ScienceOffIcon />
      </Button>

      <Button
        evenPadding
        variant={showTesting ? "solid" : "soft"}
        color={showTesting ? undefined : "gray"}
        highContrast={showTesting}
        listChild="horizontal"
        onClick={() => {
          TankFilters.mutate((draft) => {
            draft.showTesting = !draft.showTesting;
            if (draft.showTesting) draft.showNonTesting = false;
          });
        }}
      >
        <ScienceIcon />
      </Button>
    </div>
  );
}

function ConsumablesFilter() {
  const unwrap = useUnwrapper();
  const rawConsumables = TankFilters.use((state) => state.consumables);
  const consumables =
    rawConsumables.length === 0 ? consumablesArray : rawConsumables;

  const toggle = useCallback((consumable: number) => {
    TankFilters.mutate((draft) => {
      draft.consumables = draft.consumables.includes(consumable)
        ? draft.consumables.filter((other) => other !== consumable)
        : [...draft.consumables, consumable];
    });
  }, []);

  const clear = useCallback(() => {
    TankFilters.mutate((draft) => {
      draft.consumables = [];
    });
  }, []);

  const trigger = consumables
    .slice(0, MAX_ICONS)
    .map((consumable) => (
      <LazyImage
        key={consumable}
        className={styles.icon}
        src={alias("api", `icons/consumables/${consumable}.webp`)}
      />
    ));

  return (
    <FilterMenu trigger={trigger} count={rawConsumables.length} onClear={clear}>
      {consumablesArray.map((consumable) => {
        const consumableDefinition =
          consumableDefinitions.consumables[consumable];

        return (
          <FilterMenuOption
            key={consumable}
            checked={rawConsumables.includes(consumable)}
            value={consumable}
            onToggle={toggle}
          >
            {unwrap(consumableDefinition.name!)}

            <LazyImage
              src={alias("api", `icons/consumables/${consumable}.webp`)}
            />
          </FilterMenuOption>
        );
      })}
    </FilterMenu>
  );
}

function ProvisionsFilter() {
  const unwrap = useUnwrapper();
  const rawProvisions = TankFilters.use((state) => state.provisions);
  const provisions =
    rawProvisions.length === 0 ? provisionsArray : rawProvisions;

  const toggle = useCallback((provision: number) => {
    TankFilters.mutate((draft) => {
      draft.provisions = draft.provisions.includes(provision)
        ? draft.provisions.filter((other) => other !== provision)
        : [...draft.provisions, provision];
    });
  }, []);

  const clear = useCallback(() => {
    TankFilters.mutate((draft) => {
      draft.provisions = [];
    });
  }, []);

  const trigger = provisions
    .slice(0, MAX_ICONS)
    .map((provision) => (
      <LazyImage
        key={provision}
        className={styles.icon}
        src={alias("api", `icons/provisions/${provision}.webp`)}
      />
    ));

  return (
    <FilterMenu trigger={trigger} count={rawProvisions.length} onClear={clear}>
      {provisionsArray.map((provision) => {
        const provisionDefinition = provisionDefinitions.provisions[provision];

        return (
          <FilterMenuOption
            key={provision}
            checked={rawProvisions.includes(provision)}
            value={provision}
            onToggle={toggle}
          >
            {unwrap(provisionDefinition.name!)}

            <LazyImage
              src={alias("api", `icons/provisions/${provision}.webp`)}
            />
          </FilterMenuOption>
        );
      })}
    </FilterMenu>
  );
}

function GameModeAbilitiesFilter() {
  const strings = useStrings();
  const unwrap = useUnwrapper();
  const rawAbilities = TankFilters.use((state) => state.abilities);
  const rawPowers = TankFilters.use((state) => state.powers);

  const abilities =
    rawAbilities.length === 0 && rawPowers.length === 0
      ? Array.from(allGameModeConsumables.values())
      : rawAbilities;
  const powers =
    rawPowers.length === 0 && rawAbilities.length === 0
      ? Array.from(allGameModeProvisions.values())
      : rawPowers;

  const icons = [
    ...abilities.map((ability) =>
      alias("api", `icons/consumables/${ability}.webp`),
    ),
    ...powers.map((power) => alias("api", `icons/provisions/${power}.webp`)),
  ];

  const toggleAbility = useCallback((consumable: number) => {
    TankFilters.mutate((draft) => {
      draft.abilities = draft.abilities.includes(consumable)
        ? draft.abilities.filter((other) => other !== consumable)
        : [...draft.abilities, consumable];
    });
  }, []);

  const togglePower = useCallback((provision: number) => {
    TankFilters.mutate((draft) => {
      draft.powers = draft.powers.includes(provision)
        ? draft.powers.filter((other) => other !== provision)
        : [...draft.powers, provision];
    });
  }, []);

  const clear = useCallback(() => {
    TankFilters.mutate((draft) => {
      draft.abilities = [];
      draft.powers = [];
    });
  }, []);

  const trigger = icons
    .slice(0, MAX_ICONS)
    .map((icon) => <LazyImage key={icon} className={styles.icon} src={icon} />);

  return (
    <FilterMenu
      trigger={trigger}
      count={rawAbilities.length + rawPowers.length}
      onClear={clear}
    >
      {gameModeRoles.map(({ gameModeId, consumables, provisions }) => {
        const gameMode = gameDefinitions.gameModes[gameModeId];
        const hasNeither = consumables.length === 0 && provisions.length === 0;

        if (hasNeither) return null;

        const hasBoth = consumables.length > 0 && provisions.length > 0;

        return (
          <Fragment key={gameModeId}>
            {consumables.length > 0 && (
              <DropdownMenu.Label>
                {hasBoth
                  ? literals(strings.website.common.tank_search.active, {
                      name: unwrap(gameMode.name!),
                    })
                  : unwrap(gameMode.name!)}
              </DropdownMenu.Label>
            )}

            {consumables.map((consumable) => {
              const abilityDefinition =
                consumableDefinitions.consumables[consumable];

              return (
                <FilterMenuOption
                  key={consumable}
                  checked={rawAbilities.includes(consumable)}
                  value={consumable}
                  onToggle={toggleAbility}
                >
                  {unwrap(abilityDefinition.name!)}

                  <LazyImage
                    src={alias("api", `icons/consumables/${consumable}.webp`)}
                  />
                </FilterMenuOption>
              );
            })}

            {provisions.length > 0 && (
              <DropdownMenu.Label>
                {hasBoth
                  ? literals(strings.website.common.tank_search.passive, {
                      name: unwrap(gameMode.name!),
                    })
                  : unwrap(gameMode.name!)}
              </DropdownMenu.Label>
            )}

            {provisions.map((provision) => {
              const powerDefinition =
                provisionDefinitions.provisions[provision];

              return (
                <FilterMenuOption
                  key={provision}
                  checked={rawPowers.includes(provision)}
                  value={provision}
                  onToggle={togglePower}
                >
                  {unwrap(powerDefinition.name!)}

                  <LazyImage
                    src={alias("api", `icons/provisions/${provision}.webp`)}
                  />
                </FilterMenuOption>
              );
            })}
          </Fragment>
        );
      })}
    </FilterMenu>
  );
}
