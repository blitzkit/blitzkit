import { alias } from "@blitzkit/core";
import { Tankopedia } from "../../stores/tankopedia";
import { DuelSide } from "../../types/duelSide";
import { SandboxLoader } from "../SandboxLoader";

export function TankSandboxLoader() {
  const tank = Tankopedia.use(
    (state) => state.members[DuelSide.Protagonist].tank,
  );
  const revealed = Tankopedia.use((state) => state.revealed);

  return (
    <SandboxLoader visible={!revealed}>
      <img src={alias("api", `tanks/${tank}/icons/big.webp`)} />
    </SandboxLoader>
  );
}
