import { DotFilledIcon } from "@radix-ui/react-icons";
import { useCallback } from "react";
import type { Soapstone } from "soapstone";
import { useStrings } from "../../hooks/useStrings";
import { SortDirection } from "../../stores/tankopediaPersistent";
import type { DirectedSort } from "../../types/directedSort";
import { DropdownMenu } from "../DropdownMenu";

interface SortDirectionGroupProps<Type extends DirectedSort<unknown>> {
  sort: Soapstone<Type>;
}

// The direction half of a sort menu, labeled
export function SortDirectionGroup<Type extends DirectedSort<unknown>>({
  sort,
}: SortDirectionGroupProps<Type>) {
  const strings = useStrings();
  const direction = sort.use((state) => state.direction);

  const changeDirection = useCallback(
    (value: string) => {
      if (
        value !== SortDirection.Ascending &&
        value !== SortDirection.Descending
      ) {
        throw new Error(`Unknown sort direction: ${value}`);
      }

      sort.mutate((draft) => {
        draft.direction = value;
      });
    },
    [sort],
  );

  return (
    <>
      <DropdownMenu.Label>
        {strings.website.common.tank_search.sort.direction.label}
      </DropdownMenu.Label>
      <DropdownMenu.RadioGroup
        value={direction}
        onValueChange={changeDirection}
      >
        <DropdownMenu.RadioItem value={SortDirection.Ascending}>
          <DropdownMenu.ItemIndicator>
            <DotFilledIcon />
          </DropdownMenu.ItemIndicator>

          {strings.website.common.tank_search.sort.direction.ascending}
        </DropdownMenu.RadioItem>
        <DropdownMenu.RadioItem value={SortDirection.Descending}>
          <DropdownMenu.ItemIndicator>
            <DotFilledIcon />
          </DropdownMenu.ItemIndicator>

          {strings.website.common.tank_search.sort.direction.descending}
        </DropdownMenu.RadioItem>
      </DropdownMenu.RadioGroup>
    </>
  );
}
