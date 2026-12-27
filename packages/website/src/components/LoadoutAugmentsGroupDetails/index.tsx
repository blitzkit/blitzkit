import type { AugmentGroup } from "@blitzkit/protos";
import { useUnwrapper } from "../../hooks/useUnwrapper";
import { LoadoutDetails } from "../LoadoutDetails";

interface LoadoutAugmentsGroupDetailsProps {
  group: AugmentGroup;
}

export function LoadoutAugmentsGroupDetails({
  group: { name, description },
}: LoadoutAugmentsGroupDetailsProps) {
  const unwrap = useUnwrapper();

  return (
    <LoadoutDetails title={unwrap(name!)} description={unwrap(description!)} />
  );
}
