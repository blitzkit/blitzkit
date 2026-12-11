import { alias } from "@blitzkit/core";
import type { GalleryItem } from "@blitzkit/protos";
import type { GalleryEntry } from "../../hooks/useGalleryEntries";
import { useStrings } from "../../hooks/useStrings";
import type { MaybeSkeletonComponentProps } from "../../types/maybeSkeletonComponentProps";
import { GalleryCard } from "../GalleryCard";
import { GalleryPreview } from "../GalleryPreview";
import { GalleryTierDetails } from "../GalleryTierDetails";
import { useGalleryTitleShared } from "../../hooks/useGalleryTitleShared";
import styles from "./index.module.css";

type AvatarCardProps = Omit<GalleryEntry, "key">;

export function AvatarCard(
  props: MaybeSkeletonComponentProps<AvatarCardProps>,
) {
  if (props.skeleton) return <GalleryCard {...props} />;

  return <Content {...props} />;
}

function Content({ title, group }: AvatarCardProps) {
  const titleShared = useGalleryTitleShared(group);
  const images = group.items.map((item) =>
    alias("media", `avatars/${item.name}.webp`),
  );

  return (
    <GalleryCard title={title} titleShared={titleShared} images={images}>
      {group.items.toReversed().map((item) => (
        <Tier
          key={item.name}
          title={title}
          showTitle={!titleShared}
          item={item}
        />
      ))}
    </GalleryCard>
  );
}

interface TierProps {
  title: string;
  showTitle: boolean;
  item: GalleryItem;
}

function Tier({ title, showTitle, item }: TierProps) {
  const strings = useStrings();
  const src = alias("media", `avatars/${item.name}.webp`);

  return (
    <div className={styles.tier}>
      <GalleryPreview grade={item.grade} src={src} alt={title} />
      <GalleryTierDetails
        item={item}
        showTitle={showTitle}
        src={src}
        fallbackDescription={strings.avatars.no_description}
      />
    </div>
  );
}
