import { uniq } from "lodash-es";
import { DEFAULT_SESSION_COLUMNS } from "../config/session";
import { Session } from "../stores/session";

export function useSessionColumns() {
  const columns = Session.use(
    (state) => state.columns ?? DEFAULT_SESSION_COLUMNS,
  );

  // Lists saved while hidden columns still came back can hold one twice
  return uniq(columns);
}
