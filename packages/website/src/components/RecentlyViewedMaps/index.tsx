import { api } from "../../api/dynamic";
import { withErrorWrapper } from "../../hocs/withErrorWrapper";
import { withLocale } from "../../hocs/withLocale";
import { useStrings } from "../../hooks/useStrings";
import { MapFilters } from "../../stores/mapFilters";
import { MapsPersistent } from "../../stores/mapsPersistent";
import { MapCard } from "../MapCard";
import { TankCardWrapper } from "../TankCardWrapper";
import { Text } from "../Text";
import styles from "./index.module.css";

const maps = await api.maps();

export const RecentlyViewedMaps = withErrorWrapper(withLocale(Content));

function Content() {
  const strings = useStrings();

  const search = MapFilters.use((state) => state.search);
  const recentlyViewed = MapsPersistent.useDeferred(
    (state) => state.recentlyViewed,
    [],
  );

  const shown = recentlyViewed.filter((id) => id in maps.maps);

  if (search !== null || shown.length === 0) {
    return null;
  }

  return (
    <div className={styles.recent}>
      <Text color="gray" lowContrast align="center">
        {strings.maps.recent}
      </Text>

      <TankCardWrapper>
        {shown.map((id) => (
          <MapCard map={maps.maps[id]} key={id} />
        ))}
      </TankCardWrapper>
    </div>
  );
}
