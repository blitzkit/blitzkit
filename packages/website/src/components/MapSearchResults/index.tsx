import { withErrorWrapper } from "../../hocs/withErrorWrapper";
import { withLocale } from "../../hocs/withLocale";
import { useSearchedMaps } from "../../hooks/useSearchedMaps";
import { MapCard } from "../MapCard";
import { TankCardWrapper } from "../TankCardWrapper";

export const MapSearchResults = withErrorWrapper(withLocale(Content));

function Content() {
  const results = useSearchedMaps();

  return (
    <TankCardWrapper>
      {results.map((map) => (
        <MapCard map={map} key={map.id} />
      ))}
    </TankCardWrapper>
  );
}
