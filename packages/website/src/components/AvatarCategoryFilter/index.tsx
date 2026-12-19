import type { AvatarCategory } from "@blitzkit/protos";
import { useCallback } from "react";
import { AVATAR_CATEGORY_KEYS } from "../../config/gallery";
import { useStrings } from "../../hooks/useStrings";
import { AvatarFilters } from "../../stores/avatarFilters";
import { FilterMenu } from "../FilterMenu";
import { FilterMenuOption } from "../FilterMenuOption";

// None selected shows every category
export function AvatarCategoryFilter() {
  const strings = useStrings();
  const selected = AvatarFilters.use((state) => state.categories);

  const toggle = useCallback((category: AvatarCategory) => {
    AvatarFilters.mutate((draft) => {
      draft.categories = draft.categories.includes(category)
        ? draft.categories.filter((other) => other !== category)
        : [...draft.categories, category].sort();
    });
  }, []);

  const clear = useCallback(() => {
    AvatarFilters.mutate((draft) => {
      draft.categories = [];
    });
  }, []);

  return (
    <FilterMenu
      trigger={strings.avatars.category}
      count={selected.length}
      onClear={clear}
    >
      {[...AVATAR_CATEGORY_KEYS].map(([category, key]) => (
        <FilterMenuOption
          key={category}
          checked={selected.includes(category)}
          value={category}
          onToggle={toggle}
        >
          {strings.avatars.categories[key]}
        </FilterMenuOption>
      ))}
    </FilterMenu>
  );
}
