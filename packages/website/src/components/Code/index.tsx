import { classNames } from "../../ui/classNames";
import { Text, type TextProps } from "../Text";
import styles from "./index.module.css";

export function Code({ className, ...props }: TextProps) {
  return <Text className={classNames(styles.code, className)} {...props} />;
}
