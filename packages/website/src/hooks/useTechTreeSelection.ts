import { useCallback, useLayoutEffect, useState } from "react";
import { api } from "../api/dynamic";

interface TechTreeSelection {
  nation: string;
  // The tank whose routes are highlighted
  tank?: number;
  // Which of the tank's routes stands out, the cheapest until one is picked
  route?: number;
}

const [gameDefinitions, tankDefinitions] = await Promise.all([
  api.game(),
  api.tanks(),
]);

const DEFAULT_SELECTION: TechTreeSelection = {
  nation: gameDefinitions.nations[0],
};

// TechTreePreflight already worked out the nation
function readURL() {
  const slug = new URLSearchParams(window.location.search).get("tank");
  const nation = document.documentElement.dataset.techTreeNation!;
  const tank = Object.values(tankDefinitions.tanks).find(
    (tank) => tank.slug === slug,
  );

  return { nation, tank: tank?.id } satisfies TechTreeSelection;
}

function writeURL(key: "nation" | "tank", value: string) {
  const search = new URLSearchParams(window.location.search);

  search.delete("nation");
  search.delete("tank");
  search.set(key, value);
  window.history.replaceState(
    {},
    "",
    `${window.location.pathname}?${search.toString()}`,
  );
}

// The nation and tank the tech tree shows, kept in the url so it's shareable
export function useTechTreeSelection() {
  const [selection, setSelection] = useState(DEFAULT_SELECTION);

  useLayoutEffect(() => {
    const urlSelection = readURL();

    setSelection(urlSelection);
  }, []);

  const selectNation = useCallback((nation: string) => {
    document.documentElement.dataset.techTreeNation = nation;
    document.documentElement.dataset.techTreeTank = "false";

    writeURL("nation", nation);
    setSelection({ nation });
  }, []);

  const selectTank = useCallback((id: number) => {
    const { nation, slug } = tankDefinitions.tanks[id];

    document.documentElement.dataset.techTreeTank = "true";

    writeURL("tank", slug);
    setSelection({ nation, tank: id });
  }, []);

  const selectRoute = useCallback((route: number) => {
    setSelection((selection) => ({ ...selection, route }));
  }, []);

  return { ...selection, selectNation, selectTank, selectRoute };
}
