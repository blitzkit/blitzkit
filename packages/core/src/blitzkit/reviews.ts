import { staticAsset } from "@blitzkit/core";
import { Reviews } from "@blitzkit/protos/src/blitz";
import { fetchPB } from "../api";

export function fetchReviews() {
  return fetchPB(staticAsset("definitions/reviews.pb"), Reviews);
}
