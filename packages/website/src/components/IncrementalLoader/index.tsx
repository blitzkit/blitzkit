import { times } from "lodash-es";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import type { KeyedProps } from "../../types/keyedProps";
import type { MaybeSkeletonComponentProps } from "../../types/maybeSkeletonComponentProps";

export interface IncrementalLoaderProps<Props extends KeyedProps> {
  initial: number;
  intermediate: number;
  rate?: number;
  skeleton?: boolean;
  data: Props[];
  Component: (
    props: MaybeSkeletonComponentProps<Omit<Props, "key">>,
  ) => ReactNode;
}

export function IncrementalLoader<Props extends KeyedProps>({
  initial,
  rate = 2,
  data,
  skeleton,
  intermediate,
  Component,
}: IncrementalLoaderProps<Props>) {
  const [count, setCount] = useState(initial);
  const sliced = data.slice(0, count);

  const loadMore = useCallback(() => setCount((state) => state + rate), [rate]);

  useEffect(() => setCount(initial), [data, initial]);

  return (
    <>
      {!skeleton &&
        sliced.map(({ key, ...props }) => <Component key={key} {...props} />)}

      {times(
        skeleton
          ? initial + intermediate
          : Math.min(intermediate, data.length - count),
        // Keyed by count so they remount after every load: an observer only
        // reports changes, so a skeleton that stays in view would stall
        (index) => (
          <Component
            key={`${count}-${index}`}
            skeleton
            onIntersection={loadMore}
          />
        ),
      )}
    </>
  );
}
