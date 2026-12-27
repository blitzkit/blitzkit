import type { ShopCamouflage } from "@blitzkit/core";
import { memo, useCallback } from "react";
import { camouflageSwatchURL } from "../../core/blitzkit/camouflageSwatchURL";
import { IconButton } from "../IconButton";
import { LazyImage } from "../LazyImage";
import { TooltipSimple } from "../TooltipSimple";
import styles from "./index.module.css";

interface TankopediaCamouflageDrawerSwatchProps {
  item: ShopCamouflage;
  name: string;
  selected: boolean;
  onSelect(item: ShopCamouflage): void;
}

// hundreds render at once, and a pick changes only two of them
export const TankopediaCamouflageDrawerSwatch = memo(
  function TankopediaCamouflageDrawerSwatch({
    item,
    name,
    selected,
    onSelect,
  }: TankopediaCamouflageDrawerSwatchProps) {
    const select = useCallback(() => onSelect(item), [item, onSelect]);

    return (
      <TooltipSimple tooltip={name}>
        <IconButton
          color={selected ? undefined : "gray"}
          variant={selected ? "solid" : "ghost"}
          highContrast={selected}
          size="major"
          aria-pressed={selected}
          onClick={select}
        >
          <LazyImage
            className={styles["camouflage-icon"]}
            alt={name}
            src={camouflageSwatchURL(item.camouflage.id)}
          />
        </IconButton>
      </TooltipSimple>
    );
  },
);
