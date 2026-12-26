import { StatsGl } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useEffect, useMemo, type RefObject } from "react";
import styles from "./index.module.css";

interface TankopediaRendererDebugProps {
  parent: RefObject<HTMLElement>;
}

export function TankopediaRendererDebug({
  parent,
}: TankopediaRendererDebugProps) {
  const gl = useThree((state) => state.gl);

  // StatsGl patches gl.render while rendering and never restores it, which
  // would leak GPU queries once hidden and nest them once shown again
  const originalRender = useMemo(() => gl.render, [gl]);

  useEffect(() => {
    return () => {
      gl.render = originalRender;
    };
  }, [gl, originalRender]);

  return <StatsGl className={styles.stats} parent={parent} trackGPU />;
}
