import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FocusEvent,
  type KeyboardEvent,
} from "react";
import { TextField, type TextFieldProps } from "../TextField";

export interface NumberFieldProps extends Omit<
  TextFieldProps,
  "value" | "onChange" | "onFocus" | "onBlur" | "onKeyDown"
> {
  value: number;
  decimals?: number;
  min?: number;
  onValueChange?(value: number): void;
  onCommit?(value: number): void;
  onCancel?(): void;
}

export function NumberField({
  value,
  decimals,
  min,
  onValueChange,
  onCommit,
  onCancel,
  ...props
}: NumberFieldProps) {
  const format = useCallback(
    (value: number) =>
      decimals === undefined ? `${value}` : value.toFixed(decimals),
    [decimals],
  );
  const parse = useCallback(
    (text: string) => {
      const parsed = Number(text);

      if (
        text.trim() === "" ||
        !Number.isFinite(parsed) ||
        (min !== undefined && parsed < min)
      ) {
        return undefined;
      }

      return parsed;
    },
    [min],
  );
  const [text, setText] = useState(format(value));
  const [editing, setEditing] = useState(false);
  const cancelling = useRef(false);

  // follow outside changes, but never fight the user mid-typing
  useEffect(() => {
    if (!editing) setText(format(value));
  }, [value, editing, format]);

  const handleFocus = useCallback((event: FocusEvent) => {
    setEditing(true);
    (event.target as HTMLInputElement).select();
  }, []);

  const handleBlur = useCallback(() => {
    const parsed = parse(text);

    setEditing(false);
    setText(format(value));

    if (cancelling.current) {
      cancelling.current = false;

      return;
    }

    if (parsed !== undefined) onCommit?.(parsed);
  }, [parse, format, text, value, onCommit]);

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      // keep tankopedia hotkeys from firing while typing
      event.stopPropagation();

      const input = event.target as HTMLInputElement;

      switch (event.key) {
        case "Enter":
          input.blur();

          break;

        case "Escape":
          cancelling.current = true;
          input.blur();
          onCancel?.();

          break;
      }
    },
    [onCancel],
  );

  const handleChange = useCallback(
    (event: ChangeEvent) => {
      const { value } = event.target as HTMLInputElement;
      const parsed = parse(value);

      setText(value);

      if (parsed !== undefined) onValueChange?.(parsed);
    },
    [parse, onValueChange],
  );

  return (
    <TextField
      {...props}
      value={text}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
      onChange={handleChange}
    />
  );
}
