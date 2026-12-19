import { useEffect, useRef } from "react";
import { EMBED_PREVIEWS } from "../../config/embeds";
import { classNames } from "../../ui/classNames";
import { useEmbedStateCurry } from "../../stores/embedState/utilities";
import styles from "./index.module.css";

interface EmbedPreviewProps {
  name: keyof typeof EMBED_PREVIEWS;
  naked?: boolean;
}

export function EmbedPreview({ name, naked }: EmbedPreviewProps) {
  const { useEmbedState } = useEmbedStateCurry();

  const width = useEmbedState("width");
  const height = useEmbedState("height");

  const Preview = EMBED_PREVIEWS[name];

  const wrapper = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!wrapper.current) return;

    wrapper.current.classList.remove(styles.animated);
    void wrapper.current.offsetWidth;
    wrapper.current.classList.add(styles.animated);
  }, [width, height]);

  if (naked) {
    return (
      <div
        className={styles.naked}
        style={{ width: `${width}px`, height: `${height}px` }}
      >
        <Preview />
      </div>
    );
  }

  return (
    <div
      ref={wrapper}
      className={classNames(styles.preview, styles.animated)}
      style={{ width: `${width}px`, height: `${height}px` }}
    >
      <Preview />
    </div>
  );
}
