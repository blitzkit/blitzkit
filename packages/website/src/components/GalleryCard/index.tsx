import { literals } from "@blitzkit/i18n/src/literals";
import { VisuallyHidden } from "radix-ui";
import { type CSSProperties, type ReactNode } from "react";
import { GALLERY_CARD_MAX_LAYERS } from "../../config/gallery";
import { useIntersection } from "../../hooks/useIntersection";
import { useStrings } from "../../hooks/useStrings";
import type { MaybeSkeletonComponentProps } from "../../types/maybeSkeletonComponentProps";
import { Badge } from "../Badge";
import { Dialog } from "../Dialog";
import { InlineSkeleton } from "../InlineSkeleton";
import { LazyImage } from "../LazyImage";
import { Skeleton } from "../Skeleton";
import { Text } from "../Text";
import styles from "./index.module.css";

interface GalleryCardProps {
  title: string;
  // When the tiers are named apart, each shows its own name and the dialog
  // header goes untitled
  titleShared: boolean;
  // Every tier's image, lowest first
  images: string[];
  // Laid across the top of the dialog behind the header, fading out downward
  banner?: string;
  // The dialog's body, opened by the card
  children: ReactNode;
}

// Shaped by --gallery-aspect-ratio, which the gallery sets so skeletons match
// too
export function GalleryCard(
  props: MaybeSkeletonComponentProps<GalleryCardProps>,
) {
  if (props.skeleton) {
    return <CardSkeleton onIntersection={props.onIntersection} />;
  }

  return <Content {...props} />;
}

interface CardSkeletonProps {
  onIntersection?: () => void;
}

function CardSkeleton({ onIntersection }: CardSkeletonProps) {
  const card = useIntersection(onIntersection);

  return (
    <div ref={card} className={styles.card}>
      <div className={styles.stack}>
        <Skeleton className={styles.layer} />
      </div>

      <InlineSkeleton className={styles.title} />
    </div>
  );
}

function Content({
  title,
  titleShared,
  images,
  banner,
  children,
}: GalleryCardProps) {
  const strings = useStrings();
  const layers = images.slice(-GALLERY_CARD_MAX_LAYERS);
  const stackStyle = { "--count": layers.length } as CSSProperties;

  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>
        <button className={styles.card}>
          <div className={styles.stack} style={stackStyle}>
            {layers.map((src, index) => (
              <LazyImage
                key={src}
                className={styles.layer}
                style={{ "--index": index } as CSSProperties}
                src={src}
                alt={title}
              />
            ))}

            {images.length > 1 && (
              <Badge
                color="gray"
                variant="solid"
                highContrast
                className={styles.count}
              >
                {literals(strings.common.units.x, { value: images.length })}
              </Badge>
            )}
          </div>

          <Text size="minor" align="center" className={styles.title}>
            {title}
          </Text>
        </button>
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay>
          <Dialog.Content
            className={styles.content}
            data-banner={banner !== undefined}
          >
            {banner !== undefined && (
              <img className={styles.banner} src={banner} alt={title} />
            )}

            {titleShared ? (
              <Dialog.Header className={styles.header}>
                <Dialog.Title>{title}</Dialog.Title>
              </Dialog.Header>
            ) : (
              <VisuallyHidden.Root>
                <Dialog.Title>{title}</Dialog.Title>
              </VisuallyHidden.Root>
            )}

            <Dialog.Body className={styles.body}>{children}</Dialog.Body>

            <Dialog.CloseButton />
          </Dialog.Content>
        </Dialog.Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
