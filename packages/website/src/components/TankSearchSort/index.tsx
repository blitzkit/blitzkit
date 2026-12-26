import {
  CaretDownIcon,
  CaretRightIcon,
  DotFilledIcon,
  ResetIcon,
} from "@radix-ui/react-icons";
import { literals } from "@blitzkit/i18n/src/literals";
import { times } from "lodash-es";
import { useCallback, useMemo } from "react";
import { CHARACTERISTICS_GROUPS } from "../../config/characteristicsGroups";
import { SHELL_SLOT_COUNT } from "../../config/tankSearch";
import { useLocale } from "../../hooks/useLocale";
import { useStrings } from "../../hooks/useStrings";
import { TankSort } from "../../stores/tankopediaSort";
import { shellCharacteristics } from "../../tankopedia/shellCharacteristics";
import { sortableCharacteristics } from "../../tankopedia/sortableCharacteristics";
import type { RenderedCharacteristicName } from "../../types/characteristics";
import { Button } from "../Button";
import { DropdownMenu } from "../DropdownMenu";
import { MissingShellIcon } from "../MissingShellIcon";
import { SortDirectionGroup } from "../SortDirectionGroup";
import styles from "./index.module.css";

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
  const shellSlot = TankSort.use((state) => state.shellSlot);
  const strings = useStrings();
  const locale = useLocale();

  const ordinals = useMemo(
    () => new Intl.PluralRules(locale, { type: "ordinal" }),
    [locale],
  );

  const changeShellSlot = useCallback((value: string) => {
    TankSort.mutate((draft) => {
      draft.shellSlot = Number(value);
    });
  }, []);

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
              (item) =>
                "name" in item && sortableCharacteristics.has(item.name),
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

          {by !== null && shellCharacteristics.has(by) && (
            <>
              <DropdownMenu.Label>
                {strings.website.common.tank_search.sort.shell.label}
              </DropdownMenu.Label>
              <DropdownMenu.RadioGroup
                value={`${shellSlot}`}
                onValueChange={changeShellSlot}
              >
                {times(SHELL_SLOT_COUNT, (slot) => (
                  <DropdownMenu.RadioItem key={slot} value={`${slot}`}>
                    <DropdownMenu.ItemIndicator>
                      <DotFilledIcon />
                    </DropdownMenu.ItemIndicator>

                    {literals(
                      strings.website.common.tank_search.sort.shell.slot[
                        ordinals.select(slot + 1)
                      ],
                      { slot: `${slot + 1}` },
                    )}

                    <MissingShellIcon
                      className={styles["shell-icon"]}
                      data-slot={slot}
                    />
                  </DropdownMenu.RadioItem>
                ))}
              </DropdownMenu.RadioGroup>
            </>
          )}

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
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
