import styles from "./index.module.css";

interface LoadoutAugmentsWedgeProps {
  id: string;
}

// A 60 degree slice of a ring around the center of the group, in fractions of
// its 95 by 134 box. In the game's units: radii of 58 and 137, sides moved in
// by 4 and corners rounded by 10
export function LoadoutAugmentsWedge({ id }: LoadoutAugmentsWedgeProps) {
  return (
    <svg className={styles.definitions}>
      <clipPath id={id} clipPathUnits="objectBoundingBox">
        <path d="M0.1013 0.2776L0.6454 0.0549A0.1053 0.0746 0 0 1 0.7945 0.0895A1.4421 1.0224 0 0 1 0.7945 0.9105A0.1053 0.0746 0 0 1 0.6454 0.9451L0.1013 0.7224A0.1053 0.0746 0 0 1 0.0539 0.6346A0.6105 0.4328 0 0 0 0.0539 0.3654A0.1053 0.0746 0 0 1 0.1013 0.2776Z" />
      </clipPath>
    </svg>
  );
}
