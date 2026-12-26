import { Canvas } from "@react-three/fiber";
import { uniq } from "lodash-es";
import {
  Suspense,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { api } from "../../api/dynamic";
import {
  DEFAULT_MAP_EXTENT,
  MAP_CAMERA_FAR,
  MAP_CAMERA_FOV,
  MAP_CAMERA_NEAR,
  MAP_MAX_PIXEL_RATIO,
  MAP_MIN_PIXEL_RATIO,
  MAX_RECENTLY_VIEWED_MAPS,
} from "../../config/maps";
import { initialCamera } from "../../core/maps/initialCamera";
import { settleMapView } from "../../core/maps/settleMapView";
import { withErrorWrapper } from "../../hocs/withErrorWrapper";
import { withLocale } from "../../hocs/withLocale";
import { useAbsoluteMapView } from "../../hooks/useAbsoluteMapView";
import { useMounted } from "../../hooks/useMounted";
import { useUnwrapper } from "../../hooks/useUnwrapper";
import { Maps, MapView } from "../../stores/maps";
import { MapsPersistent } from "../../stores/mapsPersistent";
import { MapSandboxAxisGizmo } from "../MapSandboxAxisGizmo";
import { MapSketch } from "../MapSketch";
import { MapSandboxControls } from "../MapSandboxControls";
import { MapSandboxFrameLimiter } from "../MapSandboxFrameLimiter";
import { MapSandboxLoader } from "../MapSandboxLoader";
import { MapSandboxModel } from "../MapSandboxModel";
import { MapSandboxMinimap } from "../MapSandboxMinimap";
import { MapSandboxOptions } from "../MapSandboxOptions";
import { MapSandboxQuality } from "../MapSandboxQuality";
import { MapSandboxTitle } from "../MapSandboxTitle";
import { TankopediaFullscreen } from "../TankopediaFullscreen";
import styles from "./index.module.css";

const maps = await api.maps();

const CAMERA = {
  fov: MAP_CAMERA_FOV,
  near: MAP_CAMERA_NEAR,
  far: MAP_CAMERA_FAR,
  position: initialCamera(DEFAULT_MAP_EXTENT),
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
  const [pixelRatio, setPixelRatio] = useState(MAP_MAX_PIXEL_RATIO);

  const revealed = Maps.use((state) => state.revealed);
  const gizmo = Maps.use((state) => state.gizmo);
  const mapVisible = useAbsoluteMapView(MapView.Map);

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
        <div
          className={styles.canvas}
          data-visible={mapVisible}
          onTransitionEnd={settleMapView}
        >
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
                <MapSandboxControls />

                <Suspense fallback={null}>
                  <MapSandboxModel key={id} id={id} />
                </Suspense>

                {gizmo && <MapSandboxAxisGizmo />}
              </>
            )}
          </Canvas>
        </div>

        <MapSketch />
        <MapSandboxLoader />
        <MapSandboxTitle />
        <MapSandboxMinimap />
        <MapSandboxOptions />

        <div className={styles["corner-actions"]} data-visible={revealed}>
          <TankopediaFullscreen target={wrapper} />
        </div>
      </div>
    </div>
  );
}
