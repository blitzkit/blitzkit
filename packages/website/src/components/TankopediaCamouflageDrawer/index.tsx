import type { ShopCamouflage } from "@blitzkit/core";
import { MagnifyingGlassIcon } from "@radix-ui/react-icons";
import { sortBy, uniqBy } from "lodash-es";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
} from "react";
import { useAbsoluteSandboxTab } from "../../hooks/useAbsoluteSandboxTab";
import { useCamouflageName } from "../../hooks/useCamouflageName";
import { useBackClose } from "../../hooks/useBackClose";
import { useIsSheet } from "../../hooks/useIsSheet";
import { usePointerDownOutside } from "../../hooks/usePointerDownOutside";
import { useStrings } from "../../hooks/useStrings";
import { useTankCamouflageGroups } from "../../hooks/useTankCamouflageGroups";
import { Tankopedia } from "../../stores/tankopedia";
import { TankopediaSandboxTab } from "../../stores/tankopediaPersistent/constants";
import { CamouflageDrawerTab } from "../../tankopedia/camouflageDrawerTab";
import { camouflageTab } from "../../tankopedia/camouflageTab";
import { filterCamouflageGroups } from "../../tankopedia/filterCamouflageGroups";
import { takeOffCamouflage } from "../../tankopedia/takeOffCamouflage";
import { wearCamouflage } from "../../tankopedia/wearCamouflage";
import { DuelSide } from "../../types/duelSide";
import { PanelVariant } from "../../ui/panelVariant";
import { Card } from "../Card";
import { NoResults } from "../NoResults";
import { SheetBody } from "../SheetBody";
import { TankopediaCamouflageDrawerGroup } from "../TankopediaCamouflageDrawerGroup";
import { TankopediaSkinSwitcher } from "../TankopediaSkinSwitcher";
import { TextField } from "../TextField";
import styles from "./index.module.css";

export function TankopediaCamouflageDrawer() {
  const strings = useStrings();
  const camouflageName = useCamouflageName();

  const tankId = Tankopedia.use(
    (state) => state.members[DuelSide.Protagonist].tank,
  );
  const lookId = Tankopedia.use(
    ({ loaders }) => loaders.camouflage.requested ?? loaders.skin.requested,
  );
  const attachmentId = Tankopedia.use(
    (state) => state.loaders.attachment.requested,
  );
  const showControls = Tankopedia.use((state) => state.showControls);
  const isModelTab = useAbsoluteSandboxTab(TankopediaSandboxTab.Model);
  const sheet = useIsSheet();

  const [open, setOpen] = useState(false);
  const [requestedTab, setRequestedTab] = useState(
    CamouflageDrawerTab.Camouflages,
  );
  const [search, setSearch] = useState("");

  const drawer = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  const shopGroups = useTankCamouflageGroups(tankId);
  const items = useMemo(
    () => shopGroups.flatMap(({ camouflages }) => camouflages),
    [shopGroups],
  );

  const wornCamouflage = items.find(
    ({ camouflage }) => camouflage.id === lookId,
  );
  const wornAttachment = items.find(
    ({ camouflage }) => camouflage.id === attachmentId,
  );

  const hasAttachments = items.some(
    (item) => camouflageTab(item) === CamouflageDrawerTab.Attachments,
  );
  const tab = hasAttachments ? requestedTab : CamouflageDrawerTab.Camouflages;

  // items can share a name, and the oldest stands in for them all
  const ownItems = useMemo(() => {
    const own = items.filter(({ camouflage }) => camouflage.tank_id === tankId);
    const oldestFirst = sortBy(own, ({ camouflage }) => camouflage.id);

    return uniqBy(
      oldestFirst,
      (item) => `${camouflageTab(item)}-${camouflageName(item.camouflage)}`,
    );
  }, [items, tankId, camouflageName]);

  // the switcher outside already lists the tank's own
  const results = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();

    return filterCamouflageGroups(
      shopGroups,
      (item) =>
        camouflageTab(item) === tab &&
        item.camouflage.tank_id !== tankId &&
        camouflageName(item.camouflage).toLocaleLowerCase().includes(query),
    );
  }, [shopGroups, tankId, tab, search, camouflageName]);

  const close = useCallback(() => setOpen(false), []);
  const closeSheet = useCallback(() => {
    // a drag leaves its offset behind, which would hold the sheet there
    panel.current!.style.removeProperty("translate");
    close();
  }, [close]);

  const select = useCallback(
    (item: ShopCamouflage) => {
      wearCamouflage(item);
      close();
    },
    [close],
  );
  const toggleItem = useCallback(
    (item: ShopCamouflage) => {
      if (item === wornCamouflage || item === wornAttachment) {
        takeOffCamouflage(camouflageTab(item));
      } else {
        wearCamouflage(item);
      }

      close();
    },
    [wornCamouflage, wornAttachment, close],
  );
  const toggleTab = useCallback(
    (next: CamouflageDrawerTab) => {
      if (open && tab === next) {
        close();

        return;
      }

      if (tab !== next) setSearch("");

      // opening is how a worn item is cleared
      takeOffCamouflage(next);
      setRequestedTab(next);
      setOpen(true);

      // the top layer lets the sheet out of the viewer and over the navbar
      // without a portal. Entering it again puts it over a fullscreen viewer
      if (panel.current!.matches(":popover-open")) panel.current!.hidePopover();
      if (sheet) panel.current!.showPopover();
    },
    [open, tab, sheet, close],
  );

  const changeSearch = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    setSearch(event.target.value);
  }, []);
  const clearSearch = useCallback(() => setSearch(""), []);
  const handleSearchKey = useCallback(
    (event: KeyboardEvent) => {
      // keeps tankopedia hotkeys from firing while typing
      event.stopPropagation();

      if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
      if (search.trim() === "" || results.length === 0) return;

      select(results[0].camouflages[0]);
    },
    [search, results, select],
  );

  // the switcher counts as inside, since its buttons close the drawer
  // themselves and a + would otherwise reopen it
  usePointerDownOutside(drawer, open, close);
  useBackClose(open && sheet, close);

  // turning the screen swaps the sheet and the drawer, and only the sheet belongs
  // in the top layer
  useEffect(() => {
    close();

    if (panel.current?.matches(":popover-open")) panel.current.hidePopover();
  }, [sheet, close]);

  if (items.length === 0) return null;

  return (
    <div
      ref={drawer}
      className={styles.drawer}
      data-open={open}
      data-visible={showControls && isModelTab}
    >
      <div className={styles.switcher}>
        <TankopediaSkinSwitcher
          items={ownItems}
          wornCamouflage={wornCamouflage}
          wornAttachment={wornAttachment}
          hasAttachments={hasAttachments}
          onToggleItem={toggleItem}
          onToggleTab={toggleTab}
        />
      </div>

      <Card
        ref={panel}
        className={styles.panel}
        variant={PanelVariant.Bare}
        popover="manual"
        inert={!open}
      >
        <SheetBody
          onClose={closeSheet}
          pinned={
            <TextField
              placeholder={strings.tanks.camouflage_drawer[tab].search}
              value={search}
              onChange={changeSearch}
              onKeyDown={handleSearchKey}
            >
              <MagnifyingGlassIcon />
            </TextField>
          }
        >
          {results.length === 0 && (
            <NoResults
              body={strings.tanks.camouflage_drawer[tab].no_results}
              action={
                strings.website.common.tank_search.no_tanks_found.search_again
              }
              onAction={clearSearch}
            />
          )}

          {results.map((shopGroup) => (
            <TankopediaCamouflageDrawerGroup
              key={shopGroup.group}
              shopGroup={shopGroup}
              worn={
                tab === CamouflageDrawerTab.Attachments
                  ? wornAttachment
                  : wornCamouflage
              }
              onSelect={select}
            />
          ))}
        </SheetBody>
      </Card>
    </div>
  );
}
