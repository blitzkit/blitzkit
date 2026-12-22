import type { AugmentGroup } from "@blitzkit/protos";
import { Fragment } from "react";
import { useStrings } from "../../hooks/useStrings";
import { useUnwrapper } from "../../hooks/useUnwrapper";
import { LoadoutAugmentsEffects } from "../LoadoutAugmentsEffects";
import { LoadoutDetails } from "../LoadoutDetails";
import { Text } from "../Text";

interface LoadoutAugmentsGroupDetailsProps {
  group: AugmentGroup;
}

export function LoadoutAugmentsGroupDetails({
  group,
}: LoadoutAugmentsGroupDetailsProps) {
  const strings = useStrings();
  const unwrap = useUnwrapper();

  return (
    <LoadoutDetails
      title={unwrap(group.name!)}
      description={unwrap(group.description!)}
    >
      {group.alternatives.map((node, index) => (
        <Fragment key={node.id}>
          {index > 0 && (
            <Text weight="bold" lowContrast>
              {strings.tanks.loadout.augment_or}
            </Text>
          )}

          <LoadoutAugmentsEffects node={node} />
        </Fragment>
      ))}

      <Text lowContrast>{strings.tanks.loadout.augment_hint}</Text>
    </LoadoutDetails>
  );
}
