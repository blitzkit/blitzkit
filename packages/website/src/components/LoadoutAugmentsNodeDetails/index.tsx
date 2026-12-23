import type { AugmentNode } from "@blitzkit/protos";
import { useUnwrapper } from "../../hooks/useUnwrapper";
import { augmentName } from "../../tankopedia/augments";
import { LoadoutAugmentsEffects } from "../LoadoutAugmentsEffects";
import { LoadoutDetails } from "../LoadoutDetails";

interface LoadoutAugmentsNodeDetailsProps {
  node: AugmentNode;
}

export function LoadoutAugmentsNodeDetails({
  node,
}: LoadoutAugmentsNodeDetailsProps) {
  const unwrap = useUnwrapper();
  const name = augmentName(node);

  return (
    <LoadoutDetails title={name === undefined ? undefined : unwrap(name)}>
      <LoadoutAugmentsEffects node={node} separated={name !== undefined} />
    </LoadoutDetails>
  );
}
