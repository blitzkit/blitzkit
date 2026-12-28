import { alias } from "@blitzkit/core";
import { useCallback, useState } from "react";
import { classNames } from "../../ui/classNames";
import { LazyImage } from "../LazyImage";
import styles from "./index.module.css";

interface TechTreeFlagProps {
  nation: string;
  className?: string;
}

export function TechTreeFlag({ nation, className }: TechTreeFlagProps) {
  const [loaded, setLoaded] = useState(false);

  const handleLoad = useCallback(() => setLoaded(true), []);

  return (
    <LazyImage
      className={classNames(styles.flag, className)}
      src={alias("api", `nations/${nation}/flags/faded.webp`)}
      data-loaded={loaded}
      onLoad={handleLoad}
    />
  );
}
