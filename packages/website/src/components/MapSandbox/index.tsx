import { Canvas } from "@react-three/fiber";
import { uniq } from "lodash-es";
import {
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { api } from "../../api/dynamic";
import {
  MAP_CAMERA_FAR,
  MAP_CAMERA_FOV,
  MAP_CAMERA_NEAR,
  MAP_MAX_PIXEL_RATIO,
  MAP_MIN_PIXEL_RATIO,
  MAX_RECENTLY_VIEWED_MAPS,
} from "../../config/maps";
import { MapViewFlight } from "../../core/maps/viewFlight";
import { withErrorWrapper } from "../../hocs/withErrorWrapper";
import { withLocale } from "../../hocs/withLocale";
import { useMounted } from "../../hooks/useMounted";
import { useUnwrapper } from "../../hooks/useUnwrapper";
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
import { MapSandboxTitle } from "../MapSandboxTitle";
import { MapSandboxTopDown } from "../MapSandboxTopDown";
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

  const unwrap = useUnwrapper();
  const mounted = useMounted();
  const wrapper = useRef<HTMLDivElement>(null);
  const board = useRef<HTMLImageElement>(null);
  const minimap = useRef<HTMLDivElement>(null);
  const flight = useMemo(() => new MapViewFlight(), []);
  const [pixelRatio, setPixelRatio] = useState(MAP_MAX_PIXEL_RATIO);

  const revealed = Maps.use((state) => state.revealed);
  const gizmo = Maps.use((state) => state.gizmo);
  const view = Maps.use((state) => state.view);

  const nameLength = unwrap(maps.maps[id].name!).length;

  useEffect(() => {
    MapsPersistent.mutate((draft) => {
      draft.recentlyViewed = uniq([id, ...draft.recentlyViewed])
        .filter((mapId) => mapId in maps.maps)
        .slice(0, MAX_RECENTLY_VIEWED_MAPS);
    });
  }, [id]);

  return (
    <div
      className={styles.wrapper}
      ref={wrapper}
      style={{ "--map-name-length": nameLength } as CSSProperties}
    >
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
                />
                <MapSandboxControls flight={flight} board={board} />
                <MapSandboxMinimapTracker minimap={minimap} />

                <Suspense fallback={null}>
                  <MapSandboxModel key={id} id={id} flight={flight} />
                </Suspense>

                {gizmo && <MapSandboxAxisGizmo />}
              </>
            )}
          </Canvas>
        </div>

        <MapSandboxTopDown board={board} />
        <MapSandboxLoader />
        <MapSandboxTitle />
        <MapSandboxMinimap minimap={minimap} />
        <MapSandboxOptions />

        <div className={styles["corner-actions"]} data-visible={revealed}>
          <TankopediaFullscreen target={wrapper} />
        </div>
      </div>
    </div>
  );
}
