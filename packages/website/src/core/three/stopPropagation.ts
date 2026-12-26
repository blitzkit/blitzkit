import type { ThreeEvent } from "@react-three/fiber";

export function stopPropagation(event: ThreeEvent<PointerEvent>) {
  event.stopPropagation();
}
