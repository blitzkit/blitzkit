import type { ComponentProps } from "react";
import { classNames } from "../../ui/classNames";
import { Text } from "../Text";
import styles from "./index.module.css";

// Text floating over a point of the scene, for use in drei's Html
export function SceneLabel({
  className,
  children,
  ...props
}: ComponentProps<"div">) {
  return (
    <div className={classNames(styles.label, className)} {...props}>
      <Text>{children}</Text>
    </div>
  );
}
