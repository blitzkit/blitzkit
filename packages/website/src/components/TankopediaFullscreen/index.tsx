import { EnterFullScreenIcon, ExitFullScreenIcon } from "@radix-ui/react-icons";
import { useCallback, type RefObject } from "react";
import { useFullScreen } from "../../hooks/useFullScreen";
import { IconButton } from "../IconButton";
import styles from "./index.module.css";

interface TankopediaFullscreenProps {
  target: RefObject<HTMLElement | null>;
}

export function TankopediaFullscreen({ target }: TankopediaFullscreenProps) {
  const isFullscreen = useFullScreen();

  const handleClick = useCallback(() => {
    if (isFullscreen) {
      document.exitFullscreen();
    } else {
      target.current!.requestFullscreen();
    }
  }, [isFullscreen]);

  return (
    <IconButton
      className={styles.fullscreen}
      color={isFullscreen ? undefined : "gray"}
      variant={isFullscreen ? "solid" : "soft"}
      highContrast
      onClick={handleClick}
    >
      {isFullscreen ? <ExitFullScreenIcon /> : <EnterFullScreenIcon />}
    </IconButton>
  );
}
