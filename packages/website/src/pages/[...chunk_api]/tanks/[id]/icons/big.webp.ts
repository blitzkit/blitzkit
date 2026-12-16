import type { APIContext } from "astro";
import {
  readTankIcon,
  TankIconDensity,
  TankIconSize,
} from "../../../../../core/blitz/readTankIcon";

export { getStaticPaths } from "../_index";

export async function GET({ props }: APIContext<{ id: number }>) {
  const icon = await readTankIcon(
    props.id,
    TankIconSize.Big,
    TankIconDensity.Double,
  );

  return new Response(icon);
}
