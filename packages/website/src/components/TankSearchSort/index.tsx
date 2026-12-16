import {
  CaretDownIcon,
  CaretRightIcon,
  DotFilledIcon,
  ResetIcon,
} from "@radix-ui/react-icons";
import { CHARACTERISTICS_GROUPS } from "../../config/characteristicsGroups";
import { useStrings } from "../../hooks/useStrings";
import { TankSort } from "../../stores/tankopediaSort";
import { sortableCharacteristics } from "../../tankopedia/sortableCharacteristics";
import type { RenderedCharacteristicName } from "../../types/characteristics";
import { Button } from "../Button";
import { DropdownMenu } from "../DropdownMenu";
import { SortDirectionGroup } from "../SortDirectionGroup";

interface ItemProps {
  by: RenderedCharacteristicName;
}

function Item({ by }: ItemProps) {
  const strings = useStrings();
  const selectedBy = TankSort.use((state) => state.by);

  return (
    <DropdownMenu.CheckboxItem
      checked={selectedBy === by}
      onClick={() => {
        TankSort.mutate((draft) => {
          draft.by = by;
        });
      }}
    >
      <DropdownMenu.ItemIndicator>
        <DotFilledIcon />
      </DropdownMenu.ItemIndicator>

      {strings.tanks.characteristics.items[by]}
    </DropdownMenu.CheckboxItem>
  );
}

export function TankSearchSort() {
  const by = TankSort.use((state) => state.by);
  const strings = useStrings();

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button variant="surface" color="gray">
          {strings.website.common.tank_search.sort.label}
          <CaretDownIcon />
        </Button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Content align="end">
        <DropdownMenu.Label>
          {strings.website.common.tank_search.sort.by}
        </DropdownMenu.Label>

        <DropdownMenu.CheckboxItem
          checked={by === null || !sortableCharacteristics.has(by)}
          onClick={() => {
            TankSort.mutate((draft) => {
              draft.by = null;
            });
          }}
        >
          <DropdownMenu.ItemIndicator>
            <DotFilledIcon />
          </DropdownMenu.ItemIndicator>

          {strings.website.common.tank_search.sort.none}
        </DropdownMenu.CheckboxItem>

        {CHARACTERISTICS_GROUPS.map((group) => {
          const items = group.order.filter(
            (item) => "name" in item && sortableCharacteristics.has(item.name),
          );

          if (items.length === 0) return null;

          return (
            <DropdownMenu.Sub key={group.name}>
              <DropdownMenu.SubTrigger>
                {
                  (
                    strings.tanks.characteristics.titles as Record<
                      string,
                      string
                    >
                  )[group.name]
                }

                <CaretRightIcon />
              </DropdownMenu.SubTrigger>

              <DropdownMenu.Portal>
                <DropdownMenu.SubContent>
                  {items.map((item) => {
                    if (!("name" in item)) return null;

                    return <Item key={item.name} by={item.name} />;
                  })}
                </DropdownMenu.SubContent>
              </DropdownMenu.Portal>
            </DropdownMenu.Sub>
          );
        })}

        <SortDirectionGroup sort={TankSort} />

        <DropdownMenu.Separator />

        <DropdownMenu.Item
          data-accent="red"
          onClick={() => {
            TankSort.set(TankSort.initial);
          }}
        >
          {strings.website.common.tank_search.sort.reset}
          <ResetIcon />
        </DropdownMenu.Item>
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  );
}
