import type {
  I18nString,
  ItemDescription,
  TankDefinition,
} from "@blitzkit/protos";
import { useUnwrapper } from "../../hooks/useUnwrapper";
import { resolveItemDescription } from "../../tankopedia/describe";
import type { LoadoutChange, LoadoutDuel } from "../../types/loadoutDuel";
import { LoadoutDetails } from "../LoadoutDetails";
import { LoadoutEffects } from "../LoadoutEffects";

interface DescribedItem {
  name?: I18nString;
  description?: ItemDescription;
}

interface LoadoutItemDetailsProps {
  item: DescribedItem;
  tank: TankDefinition;
  getDuel: () => LoadoutDuel;
  compare: (duel: LoadoutDuel) => LoadoutChange;
}

export function LoadoutItemDetails({
  item: { name, description },
  tank,
  getDuel,
  compare,
}: LoadoutItemDetailsProps) {
  const unwrap = useUnwrapper();
  let text: string | undefined;

  if (description !== undefined) {
    text = unwrap(resolveItemDescription(description, tank.class));
  }

  return (
    <LoadoutDetails title={unwrap(name!)} description={text}>
      <LoadoutEffects getDuel={getDuel} compare={compare} />
    </LoadoutDetails>
  );
}
