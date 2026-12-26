import {
  parseSuspension,
  toUniqueId,
  type TankParameters,
  type VehicleDefinitionList,
} from "@blitzkit/core";
import { Suspension } from "@blitzkit/protos";
import type { APIContext } from "astro";
import { vfs } from "../../../core/blitzkit/vfs";

export { getStaticPaths } from "./_index";

const nations = await vfs
  .dir("Data/XML/item_defs/vehicles")
  .then((files) => files.filter((nation) => nation !== "common"));

export async function GET({ props }: APIContext<{ id: number }>) {
  for (const nation of nations) {
    const tanks = await vfs.xml<{ root: VehicleDefinitionList }>(
      `Data/XML/item_defs/vehicles/${nation}/list.xml`,
    );

    for (const tankKey in tanks.root) {
      if (tankKey.includes("tutorial_bot")) continue;
      if (toUniqueId(nation, tanks.root[tankKey].id) !== props.id) continue;

      const { suspension } = await vfs.yaml<TankParameters>(
        `Data/3d/Tanks/Parameters/${nation}/${tankKey}.yaml`,
      );
      let definition = Suspension.create();

      if (suspension !== undefined) definition = parseSuspension(suspension);

      const bytes = Suspension.encode(definition).finish();

      return new Response(bytes);
    }
  }
}
