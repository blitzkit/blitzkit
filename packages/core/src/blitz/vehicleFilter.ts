import type {
  CamouflageVehicleFilter,
  CamouflageVehicleFilterEntry,
  TankDefinition,
} from "@blitzkit/protos";

type FilteredTank = Pick<
  TankDefinition,
  "nation" | "dev_name" | "tags" | "tier"
>;

// VehicleFilter::MatchSubfilter: every field the entry sets has to match
function matchSubfilter(
  entry: CamouflageVehicleFilterEntry,
  tank: FilteredTank,
) {
  if (entry.extended_tags.length > 0) {
    throw new Error("TODO: port extendedTags, matched against the gun's tags");
  }

  if (entry.engine_tags.length > 0) {
    throw new Error("TODO: port engine tags");
  }

  if (entry.nations.length > 0 && !entry.nations.includes(tank.nation)) {
    return false;
  }

  if (
    entry.names.length > 0 &&
    !entry.names.includes(`${tank.nation}:${tank.dev_name}`)
  ) {
    return false;
  }

  // TODO: port whether one tag is enough; the game's data only lists one
  if (entry.tags.some((tag) => !tank.tags.includes(tag))) return false;

  if (entry.min_level !== 0 && tank.tier < entry.min_level) return false;

  if (entry.max_level !== 0 && tank.tier > entry.max_level) return false;

  return true;
}

// VehicleFilter::CheckCompatibilityWithVehicle
export function matchesVehicleFilter(
  filter: CamouflageVehicleFilter,
  tank: FilteredTank,
) {
  if (filter.exclude.some((entry) => matchSubfilter(entry, tank))) {
    return false;
  }

  return (
    filter.include.length === 0 ||
    filter.include.some((entry) => matchSubfilter(entry, tank))
  );
}
