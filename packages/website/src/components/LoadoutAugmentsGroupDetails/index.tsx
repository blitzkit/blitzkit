import type { AugmentGroup } from "@blitzkit/protos";
import { Fragment } from "react";
import { useStrings } from "../../hooks/useStrings";
import { useUnwrapper } from "../../hooks/useUnwrapper";
import { LoadoutAugmentsEffects } from "../LoadoutAugmentsEffects";
import { LoadoutDetails } from "../LoadoutDetails";
import styles from "./index.module.css";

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
            <span className={styles.or}>
              {strings.tanks.loadout.augment_or}
            </span>
          )}

          <LoadoutAugmentsEffects node={node} />
        </Fragment>
      ))}

      <span className={styles.text}>{strings.tanks.loadout.augment_hint}</span>
    </LoadoutDetails>
  );
}
