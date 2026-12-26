import {
  camouflageShopGroups,
  LOOK_CAMOUFLAGE_SLOTS,
  type ShopCamouflage,
  type ShopCamouflageGroup,
} from "@blitzkit/core";
import {
  CamouflageVisualType,
  type Camouflage,
  type TankDefinition,
} from "@blitzkit/protos";
import { Cross2Icon, MagnifyingGlassIcon } from "@radix-ui/react-icons";
import { sortBy, uniqBy } from "lodash-es";
import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { api } from "../../api/dynamic";
import { camouflageSwatchURL } from "../../core/blitzkit/camouflageSwatchURL";
import { useAbsoluteSandboxTab } from "../../hooks/useAbsoluteSandboxTab";
import { useCamouflageName } from "../../hooks/useCamouflageName";
import { useStrings } from "../../hooks/useStrings";
import { useUnwrapper } from "../../hooks/useUnwrapper";
import { Tankopedia } from "../../stores/tankopedia";
import { TankopediaSandboxTab } from "../../stores/tankopediaPersistent/constants";
import { CamouflageDrawerTab } from "../../tankopedia/camouflageDrawerTab";
import { DuelSide } from "../../types/duelSide";
import { PanelVariant } from "../../ui/panelVariant";
import { Button } from "../Button";
import { Card } from "../Card";
import { LazyImage } from "../LazyImage";
import { ScrollerOrientation } from "../Scroller";
import { ScrollerCurtains } from "../ScrollerCurtains";
import { StickyControls, StickyControlsSurface } from "../StickyControls";
import { TankopediaSkinSwitcher } from "../TankopediaSkinSwitcher";
import { Text } from "../Text";
import { TextField } from "../TextField";
import { Tooltip } from "../Tooltip";
import styles from "./index.module.css";

const camouflageDefinitions = await api.camouflages();
const tankDefinitions = await api.tanks();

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

// items can share a name, and the oldest stands in for them all
function listTab(
  items: ShopCamouflage[],
  tab: CamouflageDrawerTab,
  camouflageName: (camouflage: Camouflage) => string,
) {
  return uniqBy(
    items.filter((item) => tabOf(item) === tab),
    ({ camouflage }) => camouflageName(camouflage),
  );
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

export function TankopediaCamouflageDrawer() {
  const strings = useStrings();
  const unwrap = useUnwrapper();
  const camouflageName = useCamouflageName();
  const tankId = Tankopedia.use(
    (state) => state.members[DuelSide.Protagonist].tank,
  );
  const camouflage = Tankopedia.use(
    (state) => state.loaders.camouflage.requested,
  );
  const skin = Tankopedia.use((state) => state.loaders.skin.requested);
  const attachment = Tankopedia.use(
    (state) => state.loaders.attachment.requested,
  );
  const showControls = Tankopedia.use((state) => state.showControls);
  const isModelTab = useAbsoluteSandboxTab(TankopediaSandboxTab.Model);
  const [open, setOpen] = useState(false);
  // the hundreds of swatches render once the drawer is first opened
  const [browsed, setBrowsed] = useState(false);
  const [tab, setTab] = useState(CamouflageDrawerTab.Camouflages);
  const [search, setSearch] = useState("");
  const drawer = useRef<HTMLDivElement>(null);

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
        camouflages: uniqBy(
          camouflages.filter((item) => canShow(item, tank)),
          (item) => {
            const { camouflage, visualType } = item;

            // numbered variants of one skin share its name, and one stands in
            // for them all
            if (
              visualType === CamouflageVisualType.CAMOUFLAGE_VISUAL_TYPE_SKIN
            ) {
              return camouflageName(camouflage);
            }

            return camouflage.id;
          },
        ),
      }))
      .filter(({ camouflages }) => camouflages.length > 0);
  }, [tankId, camouflageName]);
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
          // the switcher outside already lists the tank's own
          (item) =>
            tabOf(item) === shownTab &&
            item.camouflage.tank_id !== tankId &&
            camouflageName(item.camouflage).toLocaleLowerCase().includes(query),
        ),
      }))
      .filter(({ camouflages }) => camouflages.length > 0);
  }, [shopGroups, tankId, shownTab, search, camouflageName]);
  const wornCamouflage = useMemo(
    () => findItem(shopGroups, camouflage ?? skin),
    [shopGroups, camouflage, skin],
  );
  const wornAttachment = useMemo(
    () => findItem(shopGroups, attachment),
    [shopGroups, attachment],
  );
  let wornInTab = wornCamouflage;

  if (shownTab === CamouflageDrawerTab.Attachments) wornInTab = wornAttachment;

  const tankItems = useMemo(() => {
    const items = shopGroups
      .flatMap(({ camouflages }) => camouflages)
      .filter(({ camouflage }) => camouflage.tank_id === tankId);

    return sortBy(items, ({ camouflage }) => camouflage.id);
  }, [shopGroups, tankId]);
  const tankCamouflages = useMemo(
    () => listTab(tankItems, CamouflageDrawerTab.Camouflages, camouflageName),
    [tankItems, camouflageName],
  );
  const tankAttachments = useMemo(
    () => listTab(tankItems, CamouflageDrawerTab.Attachments, camouflageName),
    [tankItems, camouflageName],
  );

  const wear = useCallback((item: ShopCamouflage) => {
    Tankopedia.mutate((draft) => {
      const { id } = item.camouflage;

      if (item.camouflage.attachment === true) {
        draft.loaders.attachment.requested = id;

        return;
      }

      // a tank wears one camouflage or skin, and an attachment over either
      switch (item.visualType) {
        case CamouflageVisualType.CAMOUFLAGE_VISUAL_TYPE_DECAL_MASK: {
          draft.loaders.camouflage.requested = id;
          draft.loaders.skin.requested = undefined;

          break;
        }

        case CamouflageVisualType.CAMOUFLAGE_VISUAL_TYPE_SKIN:
        case CamouflageVisualType.CAMOUFLAGE_VISUAL_TYPE_CUSTOM_ENTITY: {
          draft.loaders.camouflage.requested = undefined;
          draft.loaders.skin.requested = id;

          break;
        }

        default: {
          throw new Error(`Unknown camouflage visual type ${item.visualType}`);
        }
      }
    });
  }, []);
  const takeOff = useCallback((from: CamouflageDrawerTab) => {
    Tankopedia.mutate((draft) => {
      switch (from) {
        case CamouflageDrawerTab.Camouflages: {
          draft.loaders.camouflage.requested = undefined;
          draft.loaders.skin.requested = undefined;

          break;
        }

        case CamouflageDrawerTab.Attachments: {
          draft.loaders.attachment.requested = undefined;

          break;
        }
      }
    });
  }, []);
  const close = useCallback(() => setOpen(false), []);
  const toggleItem = useCallback(
    (item: ShopCamouflage) => {
      if (item === wornCamouflage || item === wornAttachment) {
        takeOff(tabOf(item));
      } else {
        wear(item);
      }

      close();
    },
    [wornCamouflage, wornAttachment, takeOff, wear, close],
  );
  const select = useCallback(
    (item: ShopCamouflage) => {
      if (item === wornAttachment) {
        takeOff(CamouflageDrawerTab.Attachments);
      } else {
        wear(item);
      }

      close();
    },
    [wornAttachment, takeOff, wear, close],
  );
  const clear = useCallback(() => {
    takeOff(shownTab);
    close();
  }, [shownTab, takeOff, close]);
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
  const changeSearch = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    setSearch(event.target.value);
  }, []);
  // keeps tankopedia hotkeys from firing while typing
  const keepHotkeys = useCallback((event: KeyboardEvent) => {
    event.stopPropagation();
  }, []);

  useEffect(() => {
    if (!open) return;

    // the switcher counts as inside, since its buttons close the panel
    // themselves and a + would otherwise reopen it
    function handlePointerDown(event: PointerEvent) {
      if (!drawer.current!.contains(event.target as Node)) close();
    }

    window.addEventListener("pointerdown", handlePointerDown, {
      capture: true,
    });

    return () => {
      window.removeEventListener("pointerdown", handlePointerDown, {
        capture: true,
      });
    };
  }, [open, close]);

  if (shopGroups.length === 0) return null;

  return (
    <div
      ref={drawer}
      className={styles.drawer}
      data-open={open}
      data-visible={showControls && isModelTab}
    >
      <div className={styles.switcher}>
        <TankopediaSkinSwitcher
          tankCamouflages={tankCamouflages}
          tankAttachments={tankAttachments}
          wornCamouflage={wornCamouflage}
          wornAttachment={wornAttachment}
          hasAttachments={hasAttachments}
          onToggleItem={toggleItem}
          onToggleTab={toggle}
        />
      </div>

      <Card className={styles.panel} variant={PanelVariant.Bare} inert={!open}>
        <div className={styles.viewport}>
          <StickyControls surface={StickyControlsSurface.Dialog}>
            <TextField
              placeholder={strings.tanks.camouflage_drawer[shownTab].search}
              value={search}
              onChange={changeSearch}
              onKeyDown={keepHotkeys}
            >
              <MagnifyingGlassIcon />
            </TextField>
          </StickyControls>

          <div className={styles.items}>
            <div className={styles.swatches}>
              <Swatch
                tooltip={strings.tanks.camouflage_drawer[shownTab].none}
                selected={wornInTab === undefined}
                onClick={clear}
              >
                <Cross2Icon className={styles["none-icon"]} />
              </Swatch>
            </div>

            {groups.length === 0 && (
              <Text weight="bold" lowContrast>
                {strings.common.search.no_results}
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
                  </div>
                </div>
              ))}
          </div>

          <ScrollerCurtains
            orientation={ScrollerOrientation.Vertical}
            startCurtain={false}
          />
        </div>

        <Button className={styles.return} size="major" onClick={close}>
          {strings.tanks.camouflage_drawer.return}
        </Button>
      </Card>
    </div>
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

// hundreds render at once, and a pick changes only two of them
const CamouflageSwatch = memo(function CamouflageSwatch({
  item,
  name,
  selected,
  onSelect,
}: CamouflageSwatchProps) {
  const select = useCallback(() => onSelect(item), [item, onSelect]);

  return (
    <Swatch tooltip={name} selected={selected} onClick={select}>
      <LazyImage
        className={styles.image}
        alt={name}
        src={camouflageSwatchURL(item)}
      />
    </Swatch>
  );
});
