import { CheckIcon } from "@radix-ui/react-icons";
import { Checkbox as _Checkbox } from "radix-ui";
import type { ReactNode } from "react";
import { Text } from "../Text";
import { composeRadixComponents } from "../../ui/compose";
import styles from "./index.module.css";

const _ = composeRadixComponents(_Checkbox, styles);

export interface CheckboxProps {
  checked: boolean;
  onCheckedChange(checked: boolean): void;
  children?: ReactNode;
}

export function Checkbox({
  checked,
  onCheckedChange,
  children,
}: CheckboxProps) {
  return (
    <label className={styles.checkbox}>
      <_.Root
        checked={checked}
        onCheckedChange={(value) => onCheckedChange(value === true)}
      >
        <_.Indicator>
          <CheckIcon />
        </_.Indicator>
      </_.Root>

      {children !== undefined && <Text lowContrast>{children}</Text>}
    </label>
  );
}
