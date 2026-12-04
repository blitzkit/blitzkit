import type { TankDefinition } from "@blitzkit/protos";
import locales from "@blitzkit/i18n/locales.json";
import { MagnifyingGlassIcon } from "@radix-ui/react-icons";
import {
  type KeyboardEventHandler,
  useCallback,
  useEffect,
  useRef,
} from "react";
import { searchTanks } from "../../core/blitzkit/searchTanks";
import { withLocale } from "../../hocs/withLocale";
import { useLocale } from "../../hooks/useLocale";
import { useStrings } from "../../hooks/useStrings";
import { TankFilters } from "../../stores/tankFilters";
import { TankSearchSort } from "../TankSearchSort";
import { TextField } from "../TextField";

interface SearchBarProps {
  onSelect?: (tank: TankDefinition) => void;
}

export const TankSearchBar = withLocale(Content);

function Content({ onSelect }: SearchBarProps) {
  const strings = useStrings();
  const locale = useLocale();

  const search = TankFilters.use((state) => state.search);

  const input = useRef<HTMLInputElement>(null);
  const previousSearch = useRef(search);

  const handleChange = useCallback(() => {
    if (!input.current) return;

    const sanitized = input.current.value.trim();

    TankFilters.mutate((draft) => {
      draft.search = sanitized.length === 0 ? null : sanitized;
    });
  }, []);

  useEffect(() => {
    // Picks up text typed before hydration
    if (input.current!.value.trim().length > 0) handleChange();
  }, []);

  useEffect(() => {
    if (previousSearch.current !== null && search === null) {
      input.current!.value = "";
    }

    previousSearch.current = search;
  }, [search]);

  const handleKeyDown = useCallback<KeyboardEventHandler>(
    (event) => {
      const { search } = TankFilters.state;
      if (event.key !== "Enter" || search === null) return;

      const [topResult] = searchTanks(search);
      if (!topResult) return;

      event.preventDefault();

      if (onSelect) {
        onSelect(topResult);
        return;
      }

      const prefix = locale === locales.default ? "" : `/${locale}`;
      window.location.href = `${prefix}/tanks/${topResult.slug}`;
    },
    [onSelect, locale],
  );

  return (
    <div style={{ display: "flex", gap: "var(--space-3)" }}>
      <TextField
        defaultValue={search ?? undefined}
        style={{ flex: 1 }}
        ref={input}
        placeholder={strings.website.common.tank_search.search_bar_hint}
        autoFocus="fine"
        onChange={handleChange}
        onKeyDown={handleKeyDown}
      >
        <MagnifyingGlassIcon />
      </TextField>

      <TankSearchSort />
    </div>
  );
}
