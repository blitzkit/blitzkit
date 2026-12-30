import { alias } from "@blitzkit/core";
import type { GalleryItem } from "@blitzkit/protos";
import type { GalleryEntry } from "../../hooks/useGalleryEntries";
import type { MaybeSkeletonComponentProps } from "../../types/maybeSkeletonComponentProps";
import { GalleryCard } from "../GalleryCard";
import { GalleryPreview } from "../GalleryPreview";
import { GalleryTierDetails } from "../GalleryTierDetails";
import { useGalleryTitleShared } from "../../hooks/useGalleryTitleShared";
import styles from "./index.module.css";

type BackgroundCardProps = Omit<GalleryEntry, "key">;

export function BackgroundCard(
  props: MaybeSkeletonComponentProps<BackgroundCardProps>,
) {
  if (props.skeleton) return <GalleryCard {...props} />;

  return <Content {...props} />;
}

function Content({ title, group }: BackgroundCardProps) {
  const titleShared = useGalleryTitleShared(group);
  const images = group.items.map((item) =>
    alias("media", `backgrounds/${item.name}/thumbnail.webp`),
  );
  const banner = alias(
    "media",
    `backgrounds/${group.items.at(-1)!.name}/battle.webp`,
  );

  return (
    <GalleryCard
      title={title}
      titleShared={titleShared}
      images={images}
      banner={banner}
    >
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
  const src = alias("media", `backgrounds/${item.name}/full.webp`);

  return (
    <div className={styles.tier}>
      <GalleryPreview grade={item.grade} src={src} alt={title} />

      <div className={styles.details}>
        <GalleryTierDetails item={item} showTitle={showTitle} src={src} />
      </div>
    </div>
  );
}
