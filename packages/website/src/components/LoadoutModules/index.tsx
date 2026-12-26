import { alias, romanize, tankIcon } from "@blitzkit/core";
import {
  ModuleType,
  type EngineDefinition,
  type GunDefinition,
  type TankDefinition,
  type TrackDefinition,
  type TurretDefinition,
  type Unlock,
} from "@blitzkit/protos";
import { useCallback, useMemo } from "react";
import { api } from "../../api/dynamic";
import { useLocale } from "../../hooks/useLocale";
import { useStrings } from "../../hooks/useStrings";
import { useUnwrapper } from "../../hooks/useUnwrapper";
import {
  hasGunVariants,
  layoutGunVariants,
  layoutModuleTree,
  stockModule,
} from "../../tankopedia/moduleTreeLayout";
import type { TankModules } from "../../tankopedia/resolveTankModules";
import { DuelSide } from "../../types/duelSide";
import type { LoadoutDuel } from "../../types/loadoutDuel";
import { compareModule } from "../../tankopedia/loadoutChanges";
import { Discriminator } from "../Discriminator";
import { IconButton } from "../IconButton";
import { LazyImage } from "../LazyImage";
import { LinkI18n } from "../LinkI18n";
import { LoadoutDetails } from "../LoadoutDetails";
import { LoadoutEffects } from "../LoadoutEffects";
import { LoadoutExtremes } from "../LoadoutExtremes";
import { LoadoutPrice } from "../LoadoutPrice";
import { LoadoutSection } from "../LoadoutSection";
import { LoadoutTree } from "../LoadoutTree";
import { LoadoutTreeCell } from "../LoadoutTreeCell";
import { LineSide, LoadoutTreeLine } from "../LoadoutTreeLine";
import { Tooltip } from "../Tooltip";
import styles from "./index.module.css";

const tanks = await api.tanks();

interface ContentProps {
  mounted: Omit<TankModules, "hull" | "shell">;
  getDuel: () => LoadoutDuel;
  onSelect: (unlock: Unlock) => void;
  hideTanks: boolean;
}

const moduleIconNames: Record<ModuleType, string> = {
  [ModuleType.MODULE_TYPE_VEHICLE]: "",
  [ModuleType.MODULE_TYPE_ENGINE]: "engine",
  [ModuleType.MODULE_TYPE_TRACKS]: "chassis",
  [ModuleType.MODULE_TYPE_TURRET]: "turret",
  [ModuleType.MODULE_TYPE_GUN]: "gun",
};

type AnyModule =
  TurretDefinition | GunDefinition | TrackDefinition | EngineDefinition;

function Content({ mounted, getDuel, onSelect, hideTanks }: ContentProps) {
  const unwrap = useUnwrapper();

  // The same gun can sit on several turrets; reversing keeps the first one,
  // which is what a linear find would return
  const modules = useMemo(
    () =>
      new Map<ModuleType, Map<number, AnyModule>>([
        [
          ModuleType.MODULE_TYPE_TRACKS,
          new Map(mounted.tank.tracks.map((track) => [track.id, track])),
        ],
        [
          ModuleType.MODULE_TYPE_ENGINE,
          new Map(mounted.tank.engines.map((engine) => [engine.id, engine])),
        ],
        [
          ModuleType.MODULE_TYPE_TURRET,
          new Map(mounted.tank.turrets.map((turret) => [turret.id, turret])),
        ],
        [
          ModuleType.MODULE_TYPE_GUN,
          new Map(
            mounted.tank.turrets
              .flatMap((turret) => turret.guns)
              .toReversed()
              .map((gun) => [gun.id, gun]),
          ),
        ],
      ]),
    [mounted.tank],
  );

  const resolve = useCallback(
    (unlock: Unlock) => {
      if (unlock.type !== ModuleType.MODULE_TYPE_VEHICLE) {
        return modules.get(unlock.type)?.get(unlock.id);
      }

      if (hideTanks) return undefined;

      return tanks.tanks[unlock.id] as TankDefinition | undefined;
    },
    [modules, hideTanks],
  );

  const gunVariants = useMemo(
    () => hasGunVariants(mounted.tank),
    [mounted.tank],
  );
  const { cells, columns, rows } = useMemo(() => {
    if (gunVariants) return layoutGunVariants(mounted.tank);

    return layoutModuleTree(
      [
        stockModule(
          ModuleType.MODULE_TYPE_GUN,
          mounted.tank.turrets[0].guns[0].id,
        ),
        stockModule(ModuleType.MODULE_TYPE_TURRET, mounted.tank.turrets[0].id),
        stockModule(ModuleType.MODULE_TYPE_ENGINE, mounted.tank.engines[0].id),
        stockModule(ModuleType.MODULE_TYPE_TRACKS, mounted.tank.tracks[0].id),
      ].filter((unlock) => resolve(unlock) !== undefined),
      (unlock) => {
        const module = resolve(unlock);
        const children =
          module !== undefined && "unlocks" in module ? module.unlocks : [];

        return children.filter((child) => resolve(child) !== undefined);
      },
      mounted.tank.module_positions,
    );
  }, [mounted.tank, resolve, gunVariants]);

  // Prices hang below the modules, so room is only reserved if the bottom row has one
  const bottomRow = Math.max(...cells.map((cell) => cell.position[0]));
  const hasBottomCost = cells.some(
    (cell) =>
      cell.position[0] === bottomRow &&
      cell.unlock !== undefined &&
      cell.unlock.cost!.value > 0,
  );

  return (
    <LoadoutTree
      className={styles.tree}
      depths={columns}
      siblings={rows}
      data-has-bottom-cost={hasBottomCost}
      data-has-gun-variants={gunVariants}
    >
      {cells.map((cell) => {
        const module = cell.unlock && resolve(cell.unlock);

        return (
          <LoadoutTreeCell
            key={cell.position.join(",")}
            className={styles.cell}
            depth={cell.position[0]}
            sibling={cell.position[1]}
          >
            {cell.trunkUp && <LoadoutTreeLine isAbove side={LineSide.Left} />}
            {cell.trunkDown && (
              <LoadoutTreeLine isAbove side={LineSide.Right} />
            )}
            {(cell.trunkUp || cell.trunkDown) && (
              <LoadoutTreeLine isAbove side={LineSide.Center} />
            )}
            {cell.snakeUp && (
              <LoadoutTreeLine hasNode isBridge side={LineSide.Left} />
            )}
            {cell.snakeDown && (
              <LoadoutTreeLine hasNode isBridge side={LineSide.Right} />
            )}
            {cell.right && <LoadoutTreeLine hasNode side={LineSide.Bottom} />}
            {cell.left && <LoadoutTreeLine hasNode side={LineSide.Top} />}

            {cell.unlock && module && (
              <ModuleNode
                unlock={cell.unlock}
                module={module}
                mounted={mounted}
                getDuel={getDuel}
                name={unwrap(module.name!)}
                onSelect={onSelect}
              />
            )}
          </LoadoutTreeCell>
        );
      })}
    </LoadoutTree>
  );
}

interface ModuleNodeProps {
  unlock: Unlock;
  module: AnyModule | TankDefinition;
  mounted: ContentProps["mounted"];
  getDuel: ContentProps["getDuel"];
  name: string;
  onSelect: ContentProps["onSelect"];
}

function ModuleNode({
  unlock,
  module,
  mounted,
  getDuel,
  name,
  onSelect,
}: ModuleNodeProps) {
  const locale = useLocale();

  const isTank = unlock.type === ModuleType.MODULE_TYPE_VEHICLE;
  const topTurret = mounted.tank.turrets.at(-1)!;

  const isSelected =
    (unlock.type === ModuleType.MODULE_TYPE_TURRET &&
      mounted.turret.id === unlock.id) ||
    (unlock.type === ModuleType.MODULE_TYPE_GUN &&
      mounted.gun.id === unlock.id) ||
    (unlock.type === ModuleType.MODULE_TYPE_ENGINE &&
      mounted.engine.id === unlock.id) ||
    (unlock.type === ModuleType.MODULE_TYPE_TRACKS &&
      mounted.track.id === unlock.id);

  const isTop =
    (unlock.type === ModuleType.MODULE_TYPE_TURRET &&
      unlock.id === topTurret.id) ||
    (unlock.type === ModuleType.MODULE_TYPE_GUN &&
      unlock.id === topTurret.guns.at(-1)!.id) ||
    (unlock.type === ModuleType.MODULE_TYPE_ENGINE &&
      unlock.id === mounted.tank.engines.at(-1)!.id) ||
    (unlock.type === ModuleType.MODULE_TYPE_TRACKS &&
      unlock.id === mounted.tank.tracks.at(-1)!.id);

  const button = (
    <IconButton
      radius="1"
      size="major"
      variant={isSelected ? "solid" : "soft"}
      highContrast={isSelected}
      color={isSelected ? (isTop ? "amber" : undefined) : "gray"}
      data-major={unlock.type === ModuleType.MODULE_TYPE_VEHICLE}
      onClick={() => {
        if (!isTank) onSelect(unlock);
      }}
    >
      <LazyImage
        className={styles.icon}
        data-tank={isTank}
        alt={name}
        src={
          isTank
            ? tankIcon(unlock.id)
            : alias("api", `icons/modules/${moduleIconNames[unlock.type]}.webp`)
        }
      />

      <Discriminator corner="top-left">{romanize(module.tier)}</Discriminator>

      <LoadoutPrice type={unlock.cost!.type} value={unlock.cost!.value} />
    </IconButton>
  );

  return (
    <Tooltip
      tooltip={
        <LoadoutDetails title={name}>
          {!isTank && (
            <LoadoutEffects
              getDuel={getDuel}
              compare={({ members }) =>
                compareModule(
                  members[DuelSide.Protagonist],
                  mounted.tank,
                  unlock,
                )
              }
            />
          )}
        </LoadoutDetails>
      }
    >
      {isTank ? (
        <LinkI18n
          locale={locale}
          href={`/tanks/${tanks.tanks[unlock.id].slug}`}
        >
          {button}
        </LinkI18n>
      ) : (
        button
      )}
    </Tooltip>
  );
}

interface LoadoutModulesProps {
  mounted: ContentProps["mounted"];
  getDuel: ContentProps["getDuel"];
  onSelect: (unlock: Unlock) => void;
  onStock: () => void;
  onMaximize: () => void;
  hideTanks?: boolean;
}

export function LoadoutModules({
  mounted,
  getDuel,
  onSelect,
  onStock,
  onMaximize,
  hideTanks = false,
}: LoadoutModulesProps) {
  const strings = useStrings();
  const hasUpgrades =
    mounted.tank.turrets.length > 1 ||
    mounted.tank.turrets[0].guns.length > 1 ||
    mounted.tank.engines.length > 1 ||
    mounted.tank.tracks.length > 1;

  return (
    <LoadoutSection
      title={strings.tanks.loadout.modules}
      actions={
        hasUpgrades && (
          <LoadoutExtremes onStock={onStock} onMaximize={onMaximize} />
        )
      }
    >
      <Content
        mounted={mounted}
        getDuel={getDuel}
        onSelect={onSelect}
        hideTanks={hideTanks}
      />
    </LoadoutSection>
  );
}
