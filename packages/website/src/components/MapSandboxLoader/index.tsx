import { alias } from "@blitzkit/core";
import { api } from "../../api/dynamic";
import { useUnwrapper } from "../../hooks/useUnwrapper";
import { Maps } from "../../stores/maps";
import { Heading } from "../Heading";
import { SandboxLoader } from "../SandboxLoader";

const maps = await api.maps();

export function MapSandboxLoader() {
  const unwrap = useUnwrapper();

  const id = Maps.use((state) => state.id);
  const revealed = Maps.use((state) => state.revealed);

  return (
    <SandboxLoader
      visible={!revealed}
      background={alias("api", `maps/${id}/icons/big.webp`)}
    >
      <Heading size="3">{unwrap(maps.maps[id].name!)}</Heading>
    </SandboxLoader>
  );
}
