import { alias } from "@blitzkit/core";
import { Suspension } from "@blitzkit/protos";
import { useLoader } from "@react-three/fiber";
import { useMemo } from "react";
import { FileLoader } from "three";

export function useSuspension(id: number) {
  const path = alias("models_tanks", `${id}/suspension.pb`);
  const buffer = useLoader(FileLoader, path, (loader) =>
    loader.setResponseType("arraybuffer"),
  ) as ArrayBuffer;

  return useMemo(() => {
    const bytes = new Uint8Array(buffer);

    return Suspension.decode(bytes);
  }, [buffer]);
}
