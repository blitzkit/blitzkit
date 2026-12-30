import { alias } from "@blitzkit/core";
import type { GunDefinition } from "@blitzkit/protos";
import type { ReactNode } from "react";
import { useUnwrapper } from "../../hooks/useUnwrapper";
import { classNames } from "../../ui/classNames";
import { ShellSelectorButton } from "../ShellSelectorButton";
import styles from "./index.module.css";

interface ShellSelectorProps {
  className?: string;
  gun: GunDefinition;
  selected: number | null;
  compact?: boolean;
  onSelect: (id: number, slot: number) => void;
  // More ShellSelectorButtons, after the gun's own shells
  children?: ReactNode;
}

export function ShellSelector({
  className,
  gun,
  selected,
  compact,
  onSelect,
  children,
}: ShellSelectorProps) {
  const unwrap = useUnwrapper();

  return (
    <div className={classNames(styles.shells, className)}>
      {gun.shells.map((shell, slot) => (
        <ShellSelectorButton
          key={shell.id}
          name={unwrap(shell.name!)}
          icon={alias("api", `icons/shells/${shell.icon}.webp`)}
          selected={shell.id === selected}
          compact={compact}
          onClick={() => onSelect(shell.id, slot)}
        />
      ))}

      {children}
    </div>
  );
}
