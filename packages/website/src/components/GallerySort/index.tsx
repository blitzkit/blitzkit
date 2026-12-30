import { CaretDownIcon, DotFilledIcon, ResetIcon } from "@radix-ui/react-icons";
import { useCallback } from "react";
import type { Soapstone } from "soapstone";
import { useStrings } from "../../hooks/useStrings";
import {
  GallerySortBy,
  type GallerySort as GallerySortState,
} from "../../types/gallerySort";
import { Button } from "../Button";
import { DropdownMenu } from "../DropdownMenu";
import { SortDirectionGroup } from "../SortDirectionGroup";

interface GallerySortProps {
  sort: Soapstone<GallerySortState>;
}

interface GallerySortOptionProps extends GallerySortProps {
  value: GallerySortBy;
  checked: boolean;
}

// TODO: have a seperate page for all avatars and backgoreunds for SEO purposes

export function GallerySort({ sort }: GallerySortProps) {
  const strings = useStrings();
  const by = sort.use((state) => state.by);

  const reset = useCallback(() => {
    sort.set(sort.initial);
  }, [sort]);

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button variant="surface" color="gray">
          {strings.website.common.tank_search.sort.label}
          <CaretDownIcon />
        </Button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end">
          <DropdownMenu.Label>
            {strings.website.common.tank_search.sort.by}
          </DropdownMenu.Label>

          {Object.values(GallerySortBy).map((value) => (
            <GallerySortOption
              key={value}
              sort={sort}
              value={value}
              checked={by === value}
            />
          ))}

          <SortDirectionGroup sort={sort} />

          <DropdownMenu.Separator />

          <DropdownMenu.Item data-accent="red" onClick={reset}>
            {strings.website.common.tank_search.sort.reset}
            <ResetIcon />
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

function GallerySortOption({ sort, value, checked }: GallerySortOptionProps) {
  const strings = useStrings();

  const select = useCallback(() => {
    sort.mutate((draft) => {
      draft.by = value;
    });
  }, [sort, value]);

  return (
    <DropdownMenu.CheckboxItem checked={checked} onClick={select}>
      <DropdownMenu.ItemIndicator>
        <DotFilledIcon />
      </DropdownMenu.ItemIndicator>

      {strings.gallery.sort[value]}
    </DropdownMenu.CheckboxItem>
  );
}
