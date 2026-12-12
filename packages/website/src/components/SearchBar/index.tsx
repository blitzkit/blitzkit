import { MagnifyingGlassIcon } from "@radix-ui/react-icons";
import { useCallback, useEffect, useRef, type KeyboardEvent } from "react";
import type { Soapstone } from "soapstone";
import type { SearchFilters } from "../../types/searchFilters";
import { classNames } from "../../ui/classNames";
import { TextField, type TextFieldProps } from "../TextField";
import styles from "./index.module.css";

interface SearchBarProps extends Omit<TextFieldProps, "onSubmit"> {
  filters: Soapstone<SearchFilters>;
  onSubmit?: (search: string) => void;
}

export function SearchBar({
  filters,
  onSubmit,
  children,
  className,
  ...props
}: SearchBarProps) {
  const search = filters.use((state) => state.search);

  const input = useRef<HTMLInputElement>(null);
  const previousSearch = useRef(search);

  const handleChange = useCallback(() => {
    const trimmed = input.current!.value.trim();

    filters.mutate((draft) => {
      draft.search = trimmed.length === 0 ? null : trimmed;
    });
  }, [filters]);

  useEffect(() => {
    // Picks up text typed before hydration
    if (input.current!.value.trim().length > 0) handleChange();
  }, [handleChange]);

  // Resetting the filters elsewhere empties the field too
  useEffect(() => {
    if (previousSearch.current !== null && search === null) {
      input.current!.value = "";
    }

    previousSearch.current = search;
  }, [search]);

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      const { search } = filters.state;

      if (event.key !== "Enter" || search === null || onSubmit === undefined) {
        return;
      }

      event.preventDefault();
      onSubmit(search);
    },
    [filters, onSubmit],
  );

  return (
    <div className={styles.bar}>
      <TextField
        autoFocus="fine"
        {...props}
        ref={input}
        className={classNames(styles.field, className)}
        defaultValue={search ?? undefined}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
      >
        <MagnifyingGlassIcon />
      </TextField>

      {children}
    </div>
  );
}
