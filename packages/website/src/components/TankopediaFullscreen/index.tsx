import { EnterFullScreenIcon, ExitFullScreenIcon } from "@radix-ui/react-icons";
import { useCallback, useEffect, useState, type RefObject } from "react";
import { IconButton } from "../IconButton";
import styles from "./index.module.css";

interface TankopediaFullscreenProps {
  target: RefObject<HTMLElement | null>;
}

export function TankopediaFullscreen({ target }: TankopediaFullscreenProps) {
  const [available, setAvailable] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    function handleFullscreenChange() {
      setIsFullscreen(document.fullscreenElement === target.current);
    }

    setAvailable(document.fullscreenEnabled);
    document.addEventListener("fullscreenchange", handleFullscreenChange);

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);

  const handleClick = useCallback(() => {
    if (isFullscreen) {
      document.exitFullscreen();
    } else {
      target.current!.requestFullscreen();
    }
  }, [isFullscreen]);

  if (!available) return null;

  return (
    <IconButton
      className={styles.fullscreen}
      variant="ghost"
      highContrast
      onClick={handleClick}
    >
      {isFullscreen ? <ExitFullScreenIcon /> : <EnterFullScreenIcon />}
    </IconButton>
  );
}
