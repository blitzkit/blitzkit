import { Canvas } from "@react-three/fiber";
import { uniq } from "lodash-es";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { api } from "../../api/dynamic";
import { MAP_GRAPHICS } from "../../config/mapGraphics";
import {
  MAP_CAMERA_FAR,
  MAP_CAMERA_FOV,
  MAP_CAMERA_NEAR,
  MAP_MIN_PIXEL_RATIO,
  MAX_RECENTLY_VIEWED_MAPS,
} from "../../config/maps";
import { MapViewFlight } from "../../core/maps/viewFlight";
import { withErrorWrapper } from "../../hocs/withErrorWrapper";
import { withLocale } from "../../hocs/withLocale";
import { useMounted } from "../../hooks/useMounted";
import { Maps, MapView } from "../../stores/maps";
import { MapsPersistent } from "../../stores/mapsPersistent";
import { MapSandboxAxisGizmo } from "../MapSandboxAxisGizmo";
import { MapSandboxControls } from "../MapSandboxControls";
import { MapSandboxFrameLimiter } from "../MapSandboxFrameLimiter";
import { MapSandboxLoader } from "../MapSandboxLoader";
import { MapSandboxModel } from "../MapSandboxModel";
import { MapSandboxMinimap } from "../MapSandboxMinimap";
import { MapSandboxMinimapTracker } from "../MapSandboxMinimapTracker";
import { MapSandboxOptions } from "../MapSandboxOptions";
import { MapSandboxQuality } from "../MapSandboxQuality";
import { MapSandboxSketchMenu } from "../MapSandboxSketchMenu";
import { MapSandboxToolbarColors } from "../MapSandboxToolbarColors";
import { MapSandboxToolbarModes } from "../MapSandboxToolbarModes";
import { MapSandboxTopDown } from "../MapSandboxTopDown";
import { SandboxEdge, SandboxEdgeSide } from "../SandboxEdge";
import { TankopediaFullscreen } from "../TankopediaFullscreen";
import styles from "./index.module.css";

const maps = await api.maps();

const CAMERA = {
  fov: MAP_CAMERA_FOV,
  near: MAP_CAMERA_NEAR,
  far: MAP_CAMERA_FAR,
};

interface MapSandboxProps {
  id: number;
}

export const MapSandbox = withErrorWrapper(
  withLocale<MapSandboxProps>(Sandbox),
);

function Sandbox({ id }: MapSandboxProps) {
  Maps.useInitialization(() => id, import.meta.env.SSR);

  const mounted = useMounted();
  const wrapper = useRef<HTMLDivElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const minimap = useRef<HTMLDivElement>(null);
  const flight = useMemo(() => new MapViewFlight(), []);
  const [pixelRatio, setPixelRatio] = useState(
    () => MAP_GRAPHICS[MapsPersistent.state.graphics].maxPixelRatio,
  );
  const [grass, setGrass] = useState(true);

  const revealed = Maps.use((state) => state.revealed);
  const gizmo = Maps.use((state) => state.gizmo);
  const view = Maps.use((state) => state.view);

  useEffect(() => {
    MapsPersistent.mutate((draft) => {
      draft.recentlyViewed = uniq([id, ...draft.recentlyViewed])
        .filter((mapId) => mapId in maps.maps)
        .slice(0, MAX_RECENTLY_VIEWED_MAPS);
    });
  }, [id]);

  return (
    <div className={styles.wrapper} ref={wrapper}>
      <div className={styles.cavity}>
        <div className={styles.canvas} data-interactive={view === MapView.Map}>
          <Canvas
            flat
            shadows
            dpr={[MAP_MIN_PIXEL_RATIO, pixelRatio]}
            frameloop="never"
            camera={CAMERA}
          >
            {mounted && (
              <>
                <MapSandboxFrameLimiter />
                <MapSandboxQuality
                  ratio={pixelRatio}
                  onRatioChange={setPixelRatio}
                  grass={grass}
                  onGrassChange={setGrass}
                />
                <MapSandboxControls flight={flight} board={board} />
                <MapSandboxMinimapTracker minimap={minimap} />

                <Suspense fallback={null}>
                  <MapSandboxModel
                    key={id}
                    id={id}
                    flight={flight}
                    grass={grass}
                  />
                </Suspense>

                {gizmo && <MapSandboxAxisGizmo />}
              </>
            )}
          </Canvas>
        </div>

        <MapSandboxTopDown board={board} />
        <MapSandboxLoader />
        <MapSandboxMinimap minimap={minimap} />
        <MapSandboxOptions />
        <MapSandboxSketchMenu />
        <MapSandboxToolbarColors />
        <MapSandboxToolbarModes />

        <SandboxEdge side={SandboxEdgeSide.BottomRight} visible={revealed}>
          <TankopediaFullscreen target={wrapper} />
        </SandboxEdge>
      </div>
    </div>
  );
}
