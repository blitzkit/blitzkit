import { alias } from "@blitzkit/core";
import { LightningBoltIcon, StarFilledIcon } from "@radix-ui/react-icons";
import { LazyImage } from "../LazyImage";

export interface LoadoutAugmentsIconProps {
  className?: string;
  icon?: string;
  isCommon: boolean;
}

export function LoadoutAugmentsIcon({
  className,
  icon,
  isCommon,
}: LoadoutAugmentsIconProps) {
  if (icon !== undefined) {
    return (
      <LazyImage
        className={className}
        src={alias("api", `icons/augments/${icon}.webp`)}
      />
    );
  }

  const Icon = isCommon ? StarFilledIcon : LightningBoltIcon;

  return <Icon className={className} />;
}
