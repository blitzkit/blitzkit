import { MagnifyingGlassIcon } from "@radix-ui/react-icons";
import type { GuessSearch } from "../../hooks/useGuessSearch";
import { useStrings } from "../../hooks/useStrings";
import { TextField } from "../TextField";
import styles from "./index.module.css";

interface GuessSearchFieldProps {
  search: GuessSearch;
  disabled?: boolean;
}

export function GuessSearchField({ search, disabled }: GuessSearchFieldProps) {
  const strings = useStrings();

  return (
    <TextField
      disabled={disabled}
      ref={search.input}
      onChange={search.requestSearch}
      className={styles.field}
      placeholder={strings.common.search.hint_tanks}
    >
      <MagnifyingGlassIcon />
    </TextField>
  );
}
