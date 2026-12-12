import type { GalleryGrade } from "@blitzkit/protos";
import { StarFilledIcon } from "@radix-ui/react-icons";
import { galleryGradeColors, galleryGradeKeys } from "../../config/gallery";
import { useStrings } from "../../hooks/useStrings";
import { Badge } from "../Badge";
import styles from "./index.module.css";

interface GalleryPreviewProps {
  grade: GalleryGrade;
  src: string;
  alt: string;
}

// A tier's image glowing in its grade's color, sized by
// --gallery-preview-width and --gallery-preview-aspect-ratio
export function GalleryPreview({ grade, src, alt }: GalleryPreviewProps) {
  const strings = useStrings();

  return (
    <div className={styles.preview} data-grade={grade}>
      <img className={styles.image} src={src} alt={alt} />

      <Badge
        color={galleryGradeColors.get(grade)}
        variant="solid"
        className={styles.grade}
      >
        <StarFilledIcon />
        {strings.gallery.grades[galleryGradeKeys.get(grade)!]}
      </Badge>
    </div>
  );
}
