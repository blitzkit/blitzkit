import { Canvas, type CanvasProps } from "@react-three/fiber";
import { useImperativeHandle, useRef, type Ref } from "react";
import { canvasRenderer } from "../../core/three/webgpu";
import { useOnScreen } from "../../hooks/useOnScreen";
import { classNames } from "../../ui/classNames";
import { CanvasCameraAspect } from "../CanvasCameraAspect";
import styles from "./index.module.css";

interface SmartCanvasProps extends Omit<CanvasProps, "ref"> {
  ref?: Ref<HTMLCanvasElement>;
}

export function SmartCanvas({
  className,
  ref,
  gl,
  children,
  ...props
}: SmartCanvasProps) {
  const canvas = useRef<HTMLCanvasElement>(null!);
  const onScreen = useOnScreen(canvas);

  useImperativeHandle(ref, () => canvas.current, []);

  return (
    <div className={classNames(styles.aligner, className)}>
      <div className={styles.canvas}>
        <Canvas
          frameloop={onScreen ? "demand" : "never"}
          ref={canvas}
          gl={canvasRenderer(gl)}
          {...props}
        >
          <CanvasCameraAspect />
          {children}
        </Canvas>
      </div>
    </div>
  );
}
