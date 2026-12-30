import { useProgress } from "@react-three/drei";
import type { ReactNode } from "react";
import { Progress } from "../Progress";
import styles from "./index.module.css";

interface SandboxLoaderProps {
  visible: boolean;
  background?: string;
  // Shown above the progress bar
  children: ReactNode;
}

export function SandboxLoader({
  visible,
  background,
  children,
}: SandboxLoaderProps) {
  const data = useProgress();

  return (
    <div className={styles.loader} data-visible={visible}>
      {background !== undefined && (
        <img className={styles.background} src={background} />
      )}

      <div className={styles.content}>
        {children}
        <Progress className={styles.progress} value={data.progress} />
      </div>
    </div>
  );
}
