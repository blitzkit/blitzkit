import { withErrorWrapper } from "../../hocs/withErrorWrapper";
import { withLocale } from "../../hocs/withLocale";
import { useSearchedMaps } from "../../hooks/useSearchedMaps";
import { MapCard } from "../MapCard";
import { MapCardWrapper } from "../MapCardWrapper";

export const MapSearchResults = withErrorWrapper(withLocale(Content));

function Content() {
  const results = useSearchedMaps();

  return (
    <MapCardWrapper>
      {results.map((map) => (
        <MapCard map={map} key={map.id} />
      ))}
    </MapCardWrapper>
  );
}
