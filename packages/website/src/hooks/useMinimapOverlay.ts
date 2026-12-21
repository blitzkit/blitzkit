import { alias } from "@blitzkit/core";
import { useEffect, useState } from "react";
import type { MapLayout } from "../core/maps/layout";
import {
  minimapOverlay,
  type MinimapOverlay,
} from "../core/maps/minimapOverlay";

export function useMinimapOverlay(id: number) {
  const [overlay, setOverlay] = useState<MinimapOverlay | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const response = await fetch(alias("api", `maps/${id}/layout.json`));

      if (!response.ok) {
        throw new Error(`Map ${id} layout failed to load: ${response.status}`);
      }

      const layout = (await response.json()) as MapLayout;

      if (!cancelled) setOverlay(minimapOverlay(layout));
    }

    setOverlay(null);
    load();

    return () => {
      cancelled = true;
    };
  }, [id]);

  return overlay;
}
