import type {
  DisplayParam,
  I18nString,
  TankDefinition,
} from "@blitzkit/protos";
import { useUnwrapper } from "../../hooks/useUnwrapper";
import { describeItem } from "../../tankopedia/describe";
import type { LoadoutChange, LoadoutDuel } from "../../types/loadoutDuel";
import { LoadoutDetails } from "../LoadoutDetails";
import { LoadoutEffects } from "../LoadoutEffects";

interface DescribedItem {
  name?: I18nString;
  description?: I18nString;
  display_params: Record<string, DisplayParam>;
}

interface LoadoutItemDetailsProps {
  item: DescribedItem;
  tank: TankDefinition;
  duel: LoadoutDuel;
  change: LoadoutChange;
}

export function LoadoutItemDetails({
  item: { name, description, display_params },
  tank,
  duel,
  change,
}: LoadoutItemDetailsProps) {
  const unwrap = useUnwrapper();
  let text: string | null = null;

  if (description !== undefined) {
    text = describeItem(unwrap(description), display_params, tank.class);
  }

  return (
    <LoadoutDetails title={unwrap(name!)} description={text ?? undefined}>
      <LoadoutEffects separated duel={duel} change={change} />
    </LoadoutDetails>
  );
}
