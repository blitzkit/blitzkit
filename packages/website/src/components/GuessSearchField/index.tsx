import { MagnifyingGlassIcon } from "@radix-ui/react-icons";
import type { GuessSearch } from "../../hooks/useGuessSearch";
import { useStrings } from "../../hooks/useStrings";
import { TextField } from "../TextField";

interface GuessSearchFieldProps {
  search: GuessSearch;
  disabled?: boolean;
  className?: string;
}

export function GuessSearchField({
  search,
  disabled,
  className,
}: GuessSearchFieldProps) {
  const strings = useStrings();

  return (
    <TextField
      disabled={disabled}
      ref={search.input}
      onChange={search.requestSearch}
      className={className}
      placeholder={strings.common.search.hint_tanks}
    >
      <MagnifyingGlassIcon />
    </TextField>
  );
}
