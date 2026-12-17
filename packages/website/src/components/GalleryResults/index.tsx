import type { ComponentProps, ReactNode } from "react";
import type { KeyedProps } from "../../types/keyedProps";
import type { MaybeSkeletonComponentProps } from "../../types/maybeSkeletonComponentProps";
import { classNames } from "../../ui/classNames";
import { IncrementalLoader } from "../IncrementalLoader";
import { Text } from "../Text";
import styles from "./index.module.css";

interface GalleryResultsProps<
  Props extends KeyedProps,
> extends ComponentProps<"div"> {
  label: string;
  data: Props[];
  Component: (
    props: MaybeSkeletonComponentProps<Omit<Props, "key">>,
  ) => ReactNode;
}

// The count over a grid of cards, shaped by --gallery-aspect-ratio and
// --gallery-card-size, which each gallery sets through className
export function GalleryResults<Props extends KeyedProps>({
  label,
  data,
  Component,
  className,
  ...props
}: GalleryResultsProps<Props>) {
  return (
    <div className={classNames(styles.results, className)} {...props}>
      <Text lowContrast align="center">
        {label}
      </Text>

      <div className={styles.grid}>
        <IncrementalLoader
          initial={2 ** 6}
          intermediate={2 ** 4}
          data={data}
          Component={Component}
        />
      </div>
    </div>
  );
}
