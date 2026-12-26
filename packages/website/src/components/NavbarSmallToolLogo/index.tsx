import { alias } from "@blitzkit/core";
import type { Tool } from "../../config/tools";
import { classNames } from "../../ui/classNames";
import styles from "./index.module.css";

interface NavbarSmallToolLogoProps {
  tool: Tool;
  className?: string;
}

export function NavbarSmallToolLogo({
  tool,
  className,
}: NavbarSmallToolLogoProps) {
  return (
    <div
      className={classNames(styles.logo, className)}
      style={{
        backgroundImage: `url(${alias(
          "api",
          `tools/${tool.id}/banners/thumbnail.webp`,
        )})`,
      }}
    />
  );
}
