import { alias } from "@blitzkit/core";
import type { ComponentProps } from "react";
import { classNames } from "../../ui/classNames";
import styles from "./index.module.css";

interface GameplayRoleIconProps extends ComponentProps<"svg"> {
  gameplayRole: number;
}

// The game's white icon as a mask, so it takes the text color like other icons
export function GameplayRoleIcon({
  gameplayRole,
  className,
  style,
  ...props
}: GameplayRoleIconProps) {
  const image = `url(${alias("api", `icons/roles/${gameplayRole}.webp`)})`;

  return (
    <svg
      className={classNames(styles.icon, className)}
      style={{
        ...style,

        maskImage: image,
      }}
      {...props}
    />
  );
}
