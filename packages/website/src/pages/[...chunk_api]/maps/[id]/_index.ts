import { api } from "../../../../api/dynamic";
import { mixStaticPaths } from "../../../../astro/mixStaticPaths";
import { getStaticPaths as _getStaticPaths } from "../../_index";

export const getStaticPaths = mixStaticPaths(_getStaticPaths, async () => {
  const maps = await api.maps();

  return Object.values(maps.maps)
    .filter((map) => map.model_id === map.id)
    .map((map) => ({
      params: { id: `${map.id}` },
      props: { id: map.id },
    }));
});
