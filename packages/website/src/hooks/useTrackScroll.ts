import { invalidate } from "@react-three/fiber";
import { useEffect } from "react";
import type { MeshStandardMaterial, Texture } from "three";
import { TRACK_TEXTURE_SLOTS } from "../config/trackTextureSlots";
import { trackScrollEvents } from "../core/blitzkit/trackScroll";
import type { TrackSide } from "../types/trackSide";

// Scrolls the materials' textures along with the tracks of a side
export function useTrackScroll(
  materials: MeshStandardMaterial[],
  side: TrackSide | undefined,
) {
  useEffect(() => {
    if (side === undefined) return;

    const event = trackScrollEvents.get(side)!;
    // The other side uses the same textures but scrolls on its own. Clones share
    // the image, and materials can share clones.
    const clones = new Map<Texture, Texture>();
    const restores: (() => void)[] = [];

    for (const material of materials) {
      for (const slot of TRACK_TEXTURE_SLOTS) {
        const texture = material[slot];

        if (texture === null) continue;
        if (!clones.has(texture)) clones.set(texture, texture.clone());

        material[slot] = clones.get(texture)!;
        restores.push(() => {
          material[slot] = texture;
        });
      }
    }

    function scroll() {
      for (const texture of clones.values()) texture.offset.y = event.last!;

      invalidate();
    }

    scroll();
    event.on(scroll);

    return () => {
      event.off(scroll);

      for (const restore of restores) restore();
      for (const texture of clones.values()) texture.dispose();
    };
  }, [materials, side]);
}
