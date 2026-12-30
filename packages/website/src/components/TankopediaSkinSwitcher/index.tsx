import type { ShopCamouflage } from "@blitzkit/core";
import { camouflageSwatchURL } from "../../core/blitzkit/camouflageSwatchURL";
import { useCamouflageName } from "../../hooks/useCamouflageName";
import { useStrings } from "../../hooks/useStrings";
import { CamouflageDrawerTab } from "../../tankopedia/camouflageDrawerTab";
import { camouflageTab } from "../../tankopedia/camouflageTab";
import { CamouflageAddIcon } from "../CamouflageAddIcon";
import { IconButton } from "../IconButton";
import { LazyImage } from "../LazyImage";
import { TankopediaSkinAnimationButton } from "../TankopediaSkinAnimationButton";
import { Tooltip } from "../Tooltip";
import styles from "./index.module.css";

interface TankopediaSkinSwitcherProps {
  items: ShopCamouflage[];
  wornCamouflage?: ShopCamouflage;
  wornAttachment?: ShopCamouflage;
  hasAttachments: boolean;
  onToggleItem(item: ShopCamouflage): void;
  onToggleTab(tab: CamouflageDrawerTab): void;
}

export function TankopediaSkinSwitcher({
  items,
  wornCamouflage,
  wornAttachment,
  hasAttachments,
  onToggleItem,
  onToggleTab,
}: TankopediaSkinSwitcherProps) {
  return (
    <div className={styles["skin-switcher"]}>
      <SwitcherGroup
        tab={CamouflageDrawerTab.Camouflages}
        items={items}
        worn={wornCamouflage}
        onToggleItem={onToggleItem}
        onToggleTab={onToggleTab}
      />

      {hasAttachments && (
        <SwitcherGroup
          tab={CamouflageDrawerTab.Attachments}
          items={items}
          worn={wornAttachment}
          onToggleItem={onToggleItem}
          onToggleTab={onToggleTab}
        />
      )}

      <TankopediaSkinAnimationButton className={styles.animate} />
    </div>
  );
}

interface SwitcherGroupProps {
  tab: CamouflageDrawerTab;
  items: ShopCamouflage[];
  worn?: ShopCamouflage;
  onToggleItem(item: ShopCamouflage): void;
  onToggleTab(tab: CamouflageDrawerTab): void;
}

function SwitcherGroup({
  tab,
  items,
  worn,
  onToggleItem,
  onToggleTab,
}: SwitcherGroupProps) {
  const strings = useStrings();
  const camouflageName = useCamouflageName();

  // a worn item that has no button of its own shows in place of the +
  const wornElsewhere = worn !== undefined && !items.includes(worn);
  const tabItems = items.filter((item) => camouflageTab(item) === tab);

  return (
    <div className={styles.group}>
      {tabItems.map((item) => {
        const name = camouflageName(item.camouflage);
        const selected = item === worn;

        return (
          <Tooltip key={item.camouflage.id} tooltip={name} side="left">
            <IconButton
              parentListChild="vertical"
              color={selected ? undefined : "gray"}
              variant={selected ? "solid" : "soft"}
              highContrast={selected}
              size="major"
              onClick={() => onToggleItem(item)}
            >
              <LazyImage
                className={styles["camouflage-icon"]}
                alt={name}
                src={camouflageSwatchURL(item.camouflage.id)}
              />
            </IconButton>
          </Tooltip>
        );
      })}

      <Tooltip tooltip={strings.tanks.camouflage_drawer[tab].label} side="left">
        <IconButton
          parentListChild="vertical"
          color={wornElsewhere ? undefined : "gray"}
          variant={wornElsewhere ? "solid" : "soft"}
          highContrast={wornElsewhere}
          size="major"
          onClick={() => onToggleTab(tab)}
        >
          {wornElsewhere ? (
            <LazyImage
              key={worn.camouflage.id}
              className={styles["camouflage-icon"]}
              alt={camouflageName(worn.camouflage)}
              src={camouflageSwatchURL(worn.camouflage.id)}
            />
          ) : (
            <CamouflageAddIcon />
          )}
        </IconButton>
      </Tooltip>
    </div>
  );
}
