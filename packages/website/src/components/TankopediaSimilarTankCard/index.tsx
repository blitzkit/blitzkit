import { literals } from "@blitzkit/i18n/src/literals";
import { api } from "../../api/dynamic";
import { useStrings } from "../../hooks/useStrings";
import type { MaybeSkeletonComponentProps } from "../../types/maybeSkeletonComponentProps";
import { TankCard } from "../TankCard";
import { TankCardSkeleton } from "../TankCardSkeleton";

interface TankopediaSimilarTankCardProps {
  id: number;
  percentage: number;
}

const tanks = await api.tanks();

export function TankopediaSimilarTankCard(
  props: MaybeSkeletonComponentProps<TankopediaSimilarTankCardProps>,
) {
  const strings = useStrings();

  if (props.skeleton) {
    return <TankCardSkeleton compact onIntersection={props.onIntersection} />;
  }

  return (
    <TankCard
      compact
      tank={tanks.tanks[props.id]}
      discriminator={literals(strings.tanks.similar.similarity, {
        percentage: props.percentage,
      })}
    />
  );
}
