import {
  alias,
  camouflageShopGroups,
  CamouflageSwatchKind,
  LOOK_CAMOUFLAGE_SLOTS,
  type ShopCamouflage,
  type ShopCamouflageGroup,
} from "@blitzkit/core";
import { CamouflageVisualType, type TankDefinition } from "@blitzkit/protos";
import {
  Cross2Icon,
  MagnifyingGlassIcon,
  PlusIcon,
} from "@radix-ui/react-icons";
import { uniqBy } from "lodash-es";
import {
  memo,
  useCallback,
  useMemo,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { api } from "../../api/dynamic";
import {
  camouflageTextureURL,
  CamouflageTextureMap,
} from "../../core/blitzkit/camouflageTextures";
import { SKIN_NUMBER_LENGTH } from "../../config/skinNumber";
import { useAbsoluteDisplay } from "../../hooks/useAbsoluteDisplay";
import { useCamouflageName } from "../../hooks/useCamouflageName";
import { useStrings } from "../../hooks/useStrings";
import { useUnwrapper } from "../../hooks/useUnwrapper";
import { Tankopedia } from "../../stores/tankopedia";
import { TankopediaDisplay } from "../../stores/tankopediaPersistent/constants";
import { Button } from "../Button";
import { IconButton } from "../IconButton";
import { LazyImage } from "../LazyImage";
import { ScrollerOrientation } from "../Scroller";
import { ScrollerCurtains } from "../ScrollerCurtains";
import { Text } from "../Text";
import { TextField } from "../TextField";
import { Tooltip } from "../Tooltip";
import styles from "./index.module.css";

const camouflageDefinitions = await api.camouflages();
const tankDefinitions = await api.tanks();

// bumps out of the drawer's edge in a 44 wide box, 160 tall with one tab and
// 208 with two, matching the CSS
const HANDLE_PATH = "M44 0C44 48 0 40 0 80S44 112 44 160Z";
const DOUBLE_HANDLE_PATH = "M44 0C44 48 0 40 0 80V128C0 168 44 160 44 208Z";
// where the drawer covers the whole viewer, matching its CSS
const NARROW_SCREEN = "(width < 44rem)";

enum CamouflageDrawerTab {
  Camouflages = "camouflages",
  Attachments = "attachments",
}

interface Look {
  camouflage?: number;
  skin?: number;
  attachment?: number;
}

// skins only build for their own tank, while every tank the shop offers an
// attachment to gets a placement for it
function canShow(item: ShopCamouflage, tank: TankDefinition) {
  if (item.camouflage.attachment === true) return true;

  switch (item.visualType) {
    case CamouflageVisualType.CAMOUFLAGE_VISUAL_TYPE_DECAL_MASK:
      return true;

    case CamouflageVisualType.CAMOUFLAGE_VISUAL_TYPE_SKIN:
    case CamouflageVisualType.CAMOUFLAGE_VISUAL_TYPE_CUSTOM_ENTITY:
      return item.camouflage.tank_id === tank.id;
  }

  throw new Error(`Unknown camouflage visual type ${item.visualType}`);
}

// the game's ATTACHMENT slot, the same split the attachment models build by
function tabOf(item: ShopCamouflage) {
  return item.camouflage.attachment === true
    ? CamouflageDrawerTab.Attachments
    : CamouflageDrawerTab.Camouflages;
}

function findItem(groups: ShopCamouflageGroup[], id: number | undefined) {
  if (id === undefined) return undefined;

  for (const { camouflages } of groups) {
    const item = camouflages.find((item) => item.camouflage.id === id);

    if (item !== undefined) return item;
  }

  return undefined;
}

function wears(look: Look, item: ShopCamouflage) {
  if (item.camouflage.attachment === true) {
    return look.attachment === item.camouflage.id;
  }

  switch (item.visualType) {
    case CamouflageVisualType.CAMOUFLAGE_VISUAL_TYPE_DECAL_MASK:
      return look.camouflage === item.camouflage.id;

    case CamouflageVisualType.CAMOUFLAGE_VISUAL_TYPE_SKIN:
    case CamouflageVisualType.CAMOUFLAGE_VISUAL_TYPE_CUSTOM_ENTITY:
      return look.skin === item.camouflage.id;
  }

  throw new Error(`Unknown camouflage visual type ${item.visualType}`);
}

function swatchURL(item: ShopCamouflage) {
  switch (item.swatch.kind) {
    case CamouflageSwatchKind.Icon:
      return alias("api", `icons/camouflages/${item.camouflage.id}.webp`);

    case CamouflageSwatchKind.Texture:
      return camouflageTextureURL({
        map: CamouflageTextureMap.Swatch,
        path: item.swatch.texture,
      });
  }
}

export function TankopediaCamouflageDrawer() {
  const strings = useStrings();
  const unwrap = useUnwrapper();
  const camouflageName = useCamouflageName();
  const tankId = Tankopedia.use((state) => state.protagonist.tank);
  const camouflage = Tankopedia.use((state) => state.camouflage);
  const skin = Tankopedia.use((state) => state.loaders.skin.requested);
  const attachment = Tankopedia.use(
    (state) => state.loaders.attachment.requested,
  );
  const skinNumber = Tankopedia.use((state) => state.skinNumber);
  const showControls = Tankopedia.use((state) => state.showControls);
  const isModelDisplay = useAbsoluteDisplay(TankopediaDisplay.Model);
  const [open, setOpen] = useState(false);
  // the hundreds of swatches render once the drawer is first opened
  const [browsed, setBrowsed] = useState(false);
  const [tab, setTab] = useState(CamouflageDrawerTab.Camouflages);
  const [search, setSearch] = useState("");

  const look = { camouflage, skin, attachment };

  const shopGroups = useMemo(() => {
    const tank = tankDefinitions.tanks[tankId];

    return camouflageShopGroups(
      camouflageDefinitions,
      tank,
      LOOK_CAMOUFLAGE_SLOTS,
    )
      .map(({ group, camouflages }) => ({
        group,
        // numbered variants of one skin share its name, and one stands in
        // for them all
        camouflages: uniqBy(
          camouflages.filter((item) => canShow(item, tank)),
          (item) =>
            item.visualType === CamouflageVisualType.CAMOUFLAGE_VISUAL_TYPE_SKIN
              ? unwrap(item.camouflage.name)
              : item.camouflage.id,
        ),
      }))
      .filter(({ camouflages }) => camouflages.length > 0);
  }, [tankId, unwrap]);
  const hasAttachments = useMemo(
    () =>
      shopGroups.some(({ camouflages }) =>
        camouflages.some(
          (item) => tabOf(item) === CamouflageDrawerTab.Attachments,
        ),
      ),
    [shopGroups],
  );
  const shownTab = hasAttachments ? tab : CamouflageDrawerTab.Camouflages;
  const groups = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();

    return shopGroups
      .map(({ group, camouflages }) => ({
        group,
        camouflages: camouflages.filter(
          (item) =>
            tabOf(item) === shownTab &&
            camouflageName(item.camouflage).toLocaleLowerCase().includes(query),
        ),
      }))
      .filter(({ camouflages }) => camouflages.length > 0);
  }, [shopGroups, shownTab, search, camouflageName]);
  const wornCamouflage = useMemo(
    () => findItem(shopGroups, camouflage ?? skin),
    [shopGroups, camouflage, skin],
  );
  const wornAttachment = useMemo(
    () => findItem(shopGroups, attachment),
    [shopGroups, attachment],
  );

  const select = useCallback(
    (item?: ShopCamouflage) => {
      Tankopedia.mutate((draft) => {
        if (item === undefined) {
          switch (shownTab) {
            case CamouflageDrawerTab.Camouflages: {
              draft.camouflage = undefined;
              draft.loaders.skin.requested = undefined;

              break;
            }

            case CamouflageDrawerTab.Attachments: {
              draft.loaders.attachment.requested = undefined;

              break;
            }
          }

          return;
        }

        const { id } = item.camouflage;

        if (item.camouflage.attachment === true) {
          draft.loaders.attachment.requested =
            draft.loaders.attachment.requested === id ? undefined : id;

          return;
        }

        // a tank wears one camouflage or skin, and an attachment over either
        switch (item.visualType) {
          case CamouflageVisualType.CAMOUFLAGE_VISUAL_TYPE_DECAL_MASK: {
            draft.camouflage = id;
            draft.loaders.skin.requested = undefined;

            break;
          }

          case CamouflageVisualType.CAMOUFLAGE_VISUAL_TYPE_SKIN:
          case CamouflageVisualType.CAMOUFLAGE_VISUAL_TYPE_CUSTOM_ENTITY: {
            draft.camouflage = undefined;
            draft.loaders.skin.requested = id;

            break;
          }

          default: {
            throw new Error(
              `Unknown camouflage visual type ${item.visualType}`,
            );
          }
        }
      });

      if (matchMedia(NARROW_SCREEN).matches) setOpen(false);
    },
    [shownTab],
  );
  const clear = useCallback(() => select(), [select]);
  const toggle = useCallback(
    (next: CamouflageDrawerTab) => {
      if (open && shownTab === next) {
        setOpen(false);

        return;
      }

      if (shownTab !== next) setSearch("");

      setTab(next);
      setOpen(true);
      setBrowsed(true);
    },
    [open, shownTab],
  );
  const close = useCallback(() => setOpen(false), []);
  const changeSearch = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    setSearch(event.target.value);
  }, []);
  const changeSkinNumber = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const number = event.target.value
        .replace(/[^0-9]/g, "")
        .slice(0, SKIN_NUMBER_LENGTH);

      Tankopedia.mutate((draft) => {
        draft.skinNumber = number;
      });
    },
    [],
  );
  // keeps tankopedia hotkeys from firing while typing
  const keepHotkeys = useCallback((event: KeyboardEvent) => {
    event.stopPropagation();
  }, []);

  if (shopGroups.length === 0) return null;

  return (
    <div
      className={styles.drawer}
      data-open={open}
      data-visible={showControls && isModelDisplay}
    >
      <div className={styles.handle} data-attachments={hasAttachments}>
        <svg
          className={styles["handle-shape"]}
          viewBox={`0 0 44 ${hasAttachments ? 208 : 160}`}
          preserveAspectRatio="none"
        >
          <path
            className={styles["handle-path"]}
            d={hasAttachments ? DOUBLE_HANDLE_PATH : HANDLE_PATH}
          />
        </svg>

        <HandleButton
          tab={CamouflageDrawerTab.Camouflages}
          dimmed={open && shownTab !== CamouflageDrawerTab.Camouflages}
          onToggle={toggle}
        >
          {wornCamouflage === undefined ? (
            <LazyImage
              className={styles["handle-icon"]}
              alt={strings.tanks.camouflage_drawer.camouflages.label}
              src={alias("api", "icons/camo.webp")}
            />
          ) : (
            <HandleSwatch item={wornCamouflage} />
          )}
        </HandleButton>

        {hasAttachments && (
          <HandleButton
            tab={CamouflageDrawerTab.Attachments}
            dimmed={open && shownTab !== CamouflageDrawerTab.Attachments}
            onToggle={toggle}
          >
            {wornAttachment === undefined ? (
              <PlusIcon className={styles["handle-plus"]} />
            ) : (
              <HandleSwatch item={wornAttachment} />
            )}
          </HandleButton>
        )}
      </div>

      <div className={styles.panel} inert={!open}>
        <div className={styles.header}>
          <Text size="major" weight="bold">
            {strings.tanks.camouflage_drawer[shownTab].label}
          </Text>

          <IconButton
            className={styles.close}
            color="gray"
            variant="ghost"
            onClick={close}
          >
            <Cross2Icon />
          </IconButton>
        </div>

        <TextField
          className={styles.search}
          placeholder={strings.tanks.camouflage_drawer[shownTab].search}
          value={search}
          onChange={changeSearch}
          onKeyDown={keepHotkeys}
        >
          <MagnifyingGlassIcon />
        </TextField>

        <div className={styles.viewport}>
          <div className={styles.swatches}>
            <Swatch
              tooltip={strings.tanks.camouflage_drawer[shownTab].none}
              selected={
                shownTab === CamouflageDrawerTab.Camouflages
                  ? camouflage === undefined && skin === undefined
                  : attachment === undefined
              }
              onClick={clear}
            >
              <Cross2Icon className={styles["none-icon"]} />
            </Swatch>
          </div>

          {groups.length === 0 && (
            <Text weight="bold" lowContrast>
              {strings.tanks.camouflage_drawer[shownTab].no_results}
            </Text>
          )}

          {browsed &&
            groups.map(({ group, camouflages }) => (
              <div className={styles.grade} key={group}>
                <Text weight="bold">
                  {unwrap(camouflageDefinitions.groups[group].name)}
                </Text>

                <div className={styles.swatches}>
                  {camouflages.map((item) => (
                    <CamouflageSwatch
                      key={item.camouflage.id}
                      item={item}
                      name={camouflageName(item.camouflage)}
                      selected={wears(look, item)}
                      onSelect={select}
                    />
                  ))}

                  {wornCamouflage?.camouflage.skin_number_allowed === true &&
                    camouflages.includes(wornCamouflage) && (
                      <TextField
                        className={styles.number}
                        placeholder={
                          strings.tanks.camouflage_drawer.camouflages.number
                        }
                        inputMode="numeric"
                        value={skinNumber}
                        onChange={changeSkinNumber}
                        onKeyDown={keepHotkeys}
                      />
                    )}
                </div>
              </div>
            ))}

          <ScrollerCurtains orientation={ScrollerOrientation.Vertical} />
        </div>

        <Button className={styles.return} size="major" onClick={close}>
          {strings.tanks.camouflage_drawer.return}
        </Button>
      </div>
    </div>
  );
}

interface HandleButtonProps {
  tab: CamouflageDrawerTab;
  dimmed: boolean;
  onToggle(tab: CamouflageDrawerTab): void;
  children: ReactNode;
}

function HandleButton({ tab, dimmed, onToggle, children }: HandleButtonProps) {
  const toggle = useCallback(() => onToggle(tab), [tab, onToggle]);

  return (
    <button
      className={styles["handle-button"]}
      data-tab={tab}
      data-dimmed={dimmed}
      onClick={toggle}
    >
      {children}
    </button>
  );
}

interface HandleSwatchProps {
  item: ShopCamouflage;
}

function HandleSwatch({ item }: HandleSwatchProps) {
  const camouflageName = useCamouflageName();

  return (
    <LazyImage
      className={styles["handle-swatch"]}
      alt={camouflageName(item.camouflage)}
      src={swatchURL(item)}
    />
  );
}

interface SwatchProps {
  tooltip: ReactNode;
  selected: boolean;
  onClick(): void;
  children: ReactNode;
}

function Swatch({ tooltip, selected, onClick, children }: SwatchProps) {
  return (
    <Tooltip tooltip={tooltip}>
      <button
        className={styles.swatch}
        data-selected={selected}
        aria-pressed={selected}
        onClick={onClick}
      >
        {children}
      </button>
    </Tooltip>
  );
}

interface CamouflageSwatchProps {
  item: ShopCamouflage;
  name: string;
  selected: boolean;
  onSelect(item: ShopCamouflage): void;
}

// hundreds render at once, and a pick or a number changes only a few of them
const CamouflageSwatch = memo(function CamouflageSwatch({
  item,
  name,
  selected,
  onSelect,
}: CamouflageSwatchProps) {
  const select = useCallback(() => onSelect(item), [item, onSelect]);

  return (
    <Swatch tooltip={name} selected={selected} onClick={select}>
      <LazyImage className={styles.image} alt={name} src={swatchURL(item)} />
    </Swatch>
  );
});
