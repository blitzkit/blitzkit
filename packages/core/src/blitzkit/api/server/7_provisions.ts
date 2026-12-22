import { BlitzTankFilterDefinitionCategory } from "@blitzkit/core";
import { I18nString, Provision, ProvisionDefinitions } from "@blitzkit/protos";
import { Cache } from "../cache";
import { ServerBlitzKitAPI6 } from "./6_consumables";

export abstract class ServerBlitzKitAPI7 extends ServerBlitzKitAPI6 {
  @Cache()
  async provisions() {
    const provisionDefinitions = ProvisionDefinitions.create();

    Object.entries(this.provisionsCommon).forEach(([key, provision]) => {
      const entry = Provision.create({
        id: provision.id,
        exclude: [],
        include: [],
        game_mode_exclusive: "gameModeFilter" in provision,
        // TODO: some items have no name, like burstMode
        name: this.getString(provision.userString) ?? I18nString.create(),
        description: this.getString(provision.description),
        display_params: this.parseDisplayParams(provision),
      });
      provisionDefinitions.provisions[provision.id] = entry;

      const includeRaw = provision.vehicleFilter?.include.vehicle;
      const excludeRaw = provision.vehicleFilter?.exclude?.vehicle;

      if (includeRaw) {
        entry.include = [];

        if ("minLevel" in includeRaw) {
          entry.include.push({
            filter_type: {
              $case: "tiers",
              value: {
                min: includeRaw.minLevel,
                max: includeRaw.maxLevel,
              },
            },
          });
        } else if ("name" in includeRaw) {
          entry.include.push({
            filter_type: {
              $case: "ids",
              value: {
                ids: this.getTankFilterIds(includeRaw.name, key, "include"),
              },
            },
          });
        } else throw new SyntaxError("Unhandled include type");

        if (provision.vehicleFilter?.include.nations) {
          entry.include.push({
            filter_type: {
              $case: "nations",
              value: {
                nations: provision.vehicleFilter.include.nations.split(" "),
              },
            },
          });
        }
      }

      if (excludeRaw) {
        entry.exclude = [];

        if ("name" in excludeRaw) {
          entry.exclude!.push({
            filter_type: {
              $case: "ids",
              value: {
                ids: this.getTankFilterIds(excludeRaw.name, key, "exclude"),
              },
            },
          });
        } else if ("extendedTags" in excludeRaw) {
          entry.exclude!.push({
            filter_type: {
              $case: "categories",
              value: {
                categories: excludeRaw.extendedTags
                  .split(" ")
                  .map(
                    (item) =>
                      this.blitzTankFilterDefinitionCategoryToBlitzkit[
                        item as BlitzTankFilterDefinitionCategory
                      ],
                  ),
              },
            },
          });
        } else throw new SyntaxError("Unhandled exclude type");

        if (provision.vehicleFilter?.exclude?.nations) {
          entry.exclude!.push({
            filter_type: {
              $case: "nations",
              value: {
                nations: provision.vehicleFilter.exclude.nations.split(" "),
              },
            },
          });
        }
      }
    });

    return provisionDefinitions;
  }
}
