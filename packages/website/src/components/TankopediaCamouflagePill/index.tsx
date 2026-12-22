import { alias, type ShopCamouflage } from "@blitzkit/core";
import { PlusIcon } from "@radix-ui/react-icons";
import { useCallback, type ReactNode } from "react";
import { camouflageSwatchURL } from "../../core/blitzkit/camouflageSwatchURL";
import { useCamouflageName } from "../../hooks/useCamouflageName";
import { useStrings } from "../../hooks/useStrings";
import { CamouflageDrawerTab } from "../../tankopedia/camouflageDrawerTab";
import { LazyImage } from "../LazyImage";
import { Tooltip } from "../Tooltip";
import styles from "./index.module.css";

interface TankopediaCamouflagePillProps {
  legendaries: ShopCamouflage[];
  // the attachments only this tank takes
  tankAttachments: ShopCamouflage[];
  wornCamouflage?: ShopCamouflage;
  wornAttachment?: ShopCamouflage;
  hasAttachments: boolean;
  openTab?: CamouflageDrawerTab;
  onToggleItem(item: ShopCamouflage): void;
  onToggleTab(tab: CamouflageDrawerTab): void;
}

// a worn item with a slot of its own isn't shown on its list's button too
function unlisted(slots: ShopCamouflage[], worn: ShopCamouflage | undefined) {
  if (worn === undefined || slots.includes(worn)) return undefined;

  return worn;
}

export function TankopediaCamouflagePill({
  legendaries,
  tankAttachments,
  wornCamouflage,
  wornAttachment,
  hasAttachments,
  openTab,
  onToggleItem,
  onToggleTab,
}: TankopediaCamouflagePillProps) {
  return (
    <div className={styles.pill} data-attachments={hasAttachments}>
      <div className={styles.camouflages}>
        {legendaries.map((item) => (
          <ItemSlot
            key={item.camouflage.id}
            item={item}
            worn={item === wornCamouflage}
            onToggle={onToggleItem}
          />
        ))}

        <TabSlot
          tab={CamouflageDrawerTab.Camouflages}
          open={openTab === CamouflageDrawerTab.Camouflages}
          worn={unlisted(legendaries, wornCamouflage)}
          onToggle={onToggleTab}
        >
          <LazyImage
            className={styles.icon}
            src={alias("api", "icons/camo.webp")}
          />
        </TabSlot>
      </div>

      {hasAttachments && (
        <div className={styles.attachments}>
          <TabSlot
            tab={CamouflageDrawerTab.Attachments}
            open={openTab === CamouflageDrawerTab.Attachments}
            worn={unlisted(tankAttachments, wornAttachment)}
            onToggle={onToggleTab}
          >
            <PlusIcon className={styles.icon} />
          </TabSlot>

          {tankAttachments.map((item) => (
            <ItemSlot
              key={item.camouflage.id}
              item={item}
              worn={item === wornAttachment}
              onToggle={onToggleItem}
            />
          ))}
        </div>
      )}
    </div>
  );
}

interface ItemSlotProps {
  item: ShopCamouflage;
  worn: boolean;
  onToggle(item: ShopCamouflage): void;
}

function ItemSlot({ item, worn, onToggle }: ItemSlotProps) {
  const camouflageName = useCamouflageName();
  const toggle = useCallback(() => onToggle(item), [item, onToggle]);

  return (
    <Tooltip side="left" tooltip={camouflageName(item.camouflage)}>
      <button
        className={styles.slot}
        data-worn={worn}
        aria-pressed={worn}
        onClick={toggle}
      >
        <SlotSwatch item={item} />
      </button>
    </Tooltip>
  );
}

interface TabSlotProps {
  tab: CamouflageDrawerTab;
  open: boolean;
  worn?: ShopCamouflage;
  onToggle(tab: CamouflageDrawerTab): void;
  children: ReactNode;
}

function TabSlot({ tab, open, worn, onToggle, children }: TabSlotProps) {
  const strings = useStrings();
  const toggle = useCallback(() => onToggle(tab), [tab, onToggle]);

  return (
    <Tooltip side="left" tooltip={strings.tanks.camouflage_drawer[tab].label}>
      <button
        className={styles.slot}
        data-open={open}
        data-worn={worn !== undefined}
        aria-expanded={open}
        onClick={toggle}
      >
        {worn === undefined ? children : <SlotSwatch item={worn} />}
      </button>
    </Tooltip>
  );
}

interface SlotSwatchProps {
  item: ShopCamouflage;
}

function SlotSwatch({ item }: SlotSwatchProps) {
  const camouflageName = useCamouflageName();

  return (
    <LazyImage
      className={styles.swatch}
      alt={camouflageName(item.camouflage)}
      src={camouflageSwatchURL(item)}
    />
  );
}
