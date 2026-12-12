import { Cross1Icon } from "@radix-ui/react-icons";
import { classNames } from "../../ui/classNames";
import type { ButtonProps } from "../Button";
import { IconButton } from "../IconButton";
import styles from "./index.module.css";

export function DialogCloseButton({ className, ...props }: ButtonProps) {
  return (
    <IconButton
      variant="solid"
      color="red"
      className={classNames(styles["close-button"], className)}
      {...props}
    >
      <Cross1Icon />
    </IconButton>
  );
}
