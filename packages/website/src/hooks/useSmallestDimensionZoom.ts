import { useThree } from "@react-three/fiber";

// three's fov is always vertical; zooming out by the aspect ratio in portrait
// makes it horizontal there, so it always spans the smallest dimension
export function useSmallestDimensionZoom() {
  const width = useThree((state) => state.size.width);
  const height = useThree((state) => state.size.height);

  // The canvas isn't measured yet
  if (width === 0 || height === 0) return 1;

  return Math.min(1, width / height);
}
