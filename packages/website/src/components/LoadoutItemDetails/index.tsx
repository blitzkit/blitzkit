import type { I18nString, ItemDescription } from "@blitzkit/protos";
import { useUnwrapper } from "../../hooks/useUnwrapper";
import { resolveItemDescription } from "../../tankopedia/describe";
import { resolveTankModules } from "../../tankopedia/resolveTankModules";
import { DuelSide } from "../../types/duelSide";
import type { LoadoutChange, LoadoutDuel } from "../../types/loadoutDuel";
import { LoadoutDetails } from "../LoadoutDetails";
import { LoadoutEffects } from "../LoadoutEffects";

interface DescribedItem {
  name?: I18nString;
  description?: ItemDescription;
}

interface LoadoutItemDetailsProps {
  item: DescribedItem;
  duel: LoadoutDuel;
  change: LoadoutChange;
}

export function LoadoutItemDetails({
  item: { name, description },
  duel,
  change,
}: LoadoutItemDetailsProps) {
  const unwrap = useUnwrapper();
  const { tank } = resolveTankModules(duel.members[DuelSide.Protagonist]);
  let text: string | undefined;

  if (description !== undefined) {
    text = unwrap(resolveItemDescription(description, tank.class));
  }

  return (
    <LoadoutDetails title={unwrap(name!)} description={text}>
      <LoadoutEffects duel={duel} change={change} />
    </LoadoutDetails>
  );
}
